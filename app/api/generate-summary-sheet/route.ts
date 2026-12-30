import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { ANTHROPIC_VERSION, getClaudeApiKey } from '@/lib/claudeClient';
import {
  SUMMARY_SHEET_MAX_BYTES,
  normalizeSummarySheet,
} from '@/lib/summarySheet';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SUMMARY_MODEL = 'claude-sonnet-5-5';
const MAX_VERCEL_SAFE_BYTES = 4.2 * 1024 * 1024; // stay safely inside Vercel's 4.5 MB body limit

function getServerSupabase() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !serviceKey) {
    throw new Error('Supabase server credentials are not configured.');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function isMissingColumnError(err: any): boolean {
  const msg = String(err?.message || err?.details || err || '').toLowerCase();
  return (
    msg.includes('summary_sheet') &&
    (msg.includes('does not exist') ||
      msg.includes('could not find') ||
      msg.includes('schema cache'))
  );
}

function extractNotesPlainText(content: any[]): string {
  if (!Array.isArray(content)) return '';
  const lines: string[] = [];
  for (const b of content) {
    if (!b) continue;
    const text = Array.isArray(b.content)
      ? b.content.map((c: any) => (typeof c?.text === 'string' ? c.text : '')).join('').trim()
      : '';
    if (!text) continue;
    if (b.type === 'heading') {
      lines.push(`\n## ${text}`);
    } else if (b.type === 'bulletListItem') {
      lines.push(`- ${text}`);
    } else if (b.type === 'quote') {
      lines.push(`> ${text}`);
    } else {
      lines.push(text);
    }
  }
  return lines.join('\n').trim();
}

function extractAndParseJson(rawText: string): any {
  const attempts: string[] = [];
  const trimmed = rawText.trim();

  // 1. Direct parse
  attempts.push(trimmed);

  // 2. Strip markdown code fences (```json ... ``` or ``` ... ```)
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    attempts.push(fenceMatch[1].trim());
  }
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  attempts.push(stripped);

  // 3. Slice from first '{' to last '}'
  const firstBrace = stripped.indexOf('{');
  const lastBrace = stripped.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    attempts.push(stripped.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of attempts) {
    if (!candidate) continue;
    try {
      return JSON.parse(candidate);
    } catch {}
    // Try removing trailing commas before } or ]
    try {
      const noTrailingCommas = candidate.replace(/,(\s*[}\]])/g, '$1');
      return JSON.parse(noTrailingCommas);
    } catch {}
  }

  // 4. Final salvage pass for truncated JSON: slice from first '{', strip trailing partial token, close open brackets/braces
  if (firstBrace !== -1) {
    let partial = stripped.slice(firstBrace).replace(/,(\s*)$/, '').replace(/,\s*"[^"]*"?\s*:?\s*[^,}\]]*$/, '');
    let inString = false;
    let escaped = false;
    const stack: string[] = [];
    for (let i = 0; i < partial.length; i++) {
      const ch = partial[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      if (ch === '{') stack.push('}');
      else if (ch === '[') stack.push(']');
      else if ((ch === '}' || ch === ']') && stack.length > 0 && stack[stack.length - 1] === ch) {
        stack.pop();
      }
    }
    if (inString) partial += '"';
    partial = partial.replace(/,(\s*)$/, '');
    while (stack.length > 0) {
      partial += stack.pop();
    }
    partial = partial.replace(/,(\s*[}\]])/g, '$1');
    try {
      return JSON.parse(partial);
    } catch {}
  }

  return null;
}

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Missing presentation id' }, { status: 400 });
    }

    const supabase = getServerSupabase();
    const { data, error } = await supabase
      .from('documents')
      .select('summary_sheet')
      .eq('id', id)
      .single();

    if (error) {
      if (isMissingColumnError(error)) {
        return NextResponse.json({
          summary_sheet: null,
          migrationRequired: true,
        });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      summary_sheet: data?.summary_sheet || null,
      migrationRequired: false,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load summary sheet' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const presentationId = String(formData.get('presentationId') || '').trim();
    const file = formData.get('file');

    if (!presentationId) {
      return NextResponse.json({ error: 'Missing presentationId' }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Please attach a Red Whale GEMS image (.png, .jpg, .webp) or PDF.' },
        { status: 400 }
      );
    }
    if (file.size === 0 || file.size > SUMMARY_SHEET_MAX_BYTES) {
      return NextResponse.json(
        { error: 'File must be non-empty and under 20 MB.' },
        { status: 400 }
      );
    }
    if (file.size > MAX_VERCEL_SAFE_BYTES) {
      return NextResponse.json(
        {
          error: `File is too large (${(file.size / (1024 * 1024)).toFixed(
            1
          )} MB). Please upload a smaller PDF or screenshot (max ~4.2 MB).`,
        },
        { status: 413 }
      );
    }

    const lowerName = file.name.toLowerCase();
    let mediaType: 'image/png' | 'image/jpeg' | 'image/webp' | 'application/pdf' | null = null;
    if (file.type === 'application/pdf' || lowerName.endsWith('.pdf')) {
      mediaType = 'application/pdf';
    } else if (file.type === 'image/png' || lowerName.endsWith('.png')) {
      mediaType = 'image/png';
    } else if (
      file.type === 'image/jpeg' ||
      file.type === 'image/jpg' ||
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg')
    ) {
      mediaType = 'image/jpeg';
    } else if (file.type === 'image/webp' || lowerName.endsWith('.webp')) {
      mediaType = 'image/webp';
    }

    if (!mediaType) {
      return NextResponse.json(
        { error: 'Unsupported file type. Upload a PNG, JPG, WEBP, or PDF file.' },
        { status: 400 }
      );
    }

    // Read file strictly into transient memory — never persisted to disk or storage
    const arrayBuffer = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString('base64');

    const supabase = getServerSupabase();
    const { data: doc, error: docErr } = await supabase
      .from('documents')
      .select('id, title, content')
      .eq('id', presentationId)
      .single();

    if (docErr || !doc) {
      return NextResponse.json(
        { error: docErr?.message || 'Presentation not found' },
        { status: 404 }
      );
    }

    const existingNotes = extractNotesPlainText(doc.content || []).slice(0, 18000);
    const apiKey = getClaudeApiKey();

    const promptText = `You are a senior UK General Practitioner, MRCGP examiner, and clinical design editor building a concise, scannable, single-page GP Summary Sheet for "${doc.title}".

You have TWO inputs:
1. The attached Red Whale GEMS sheet (image or PDF) — extract its visual decision pathway, thresholds, diagnostic cut-offs, dosing bands, special-group caveats, and red flags.
2. Laksha's existing presentation notes below — merge and deduplicate every unique clinical pearl, conference insight, UK dosing rule, and local referral threshold.

STRICT RULES:
- Merge everything seamlessly into ONE clean, deduplicated JSON structure.
- NEVER include "Previous / Manual Notes" or "[Previous · ...]" tags anywhere.
- Use concise, compact inline bracketed citation pills where helpful: [NICE CKS], [NICE NG245], [NICE NG12], [BNF], [BAD], [RCOG], [UKHSA], [Red Whale GEMS], [Personal / Conference Note].
- Do NOT invent URLs or exact publication dates. Keep every source label short and factual.
- Ensure exact UK BNF doses, weight/age cut-offs, monitoring points, and NICE NG12 2WW thresholds are accurate.
- For "flowchart_steps", create 3 to 7 crisp sequential decision/action nodes capturing the core clinical pathway from first presentation through escalation/referral. Use "tone" from: "sage" | "blue" | "butter" | "blush" | "lavender".

Return ONLY valid JSON matching this EXACT schema (no markdown fences, no commentary):
{
  "guideline_tag": "Short header tag e.g. BTS/NICE/SIGN 2024 · NG245",
  "title": "${doc.title}",
  "assessment_cards": [
    { "label": "Short Card Title (e.g. Key History, Differential Clues, Investigations)", "points": ["Concise bullet [NICE CKS]", "..."] }
  ],
  "examine_for": ["Focused clinical sign or bedside check", "..."],
  "flowchart_steps": [
    {
      "step": 1,
      "condition": "Decision node or severity tier",
      "threshold": "Optional cut-off e.g. FeNO ≥50 ppb",
      "action": "Crisp action/treatment instruction [BNF]",
      "doses": ["Optional drug + dose pill"],
      "outcome": "Short outcome pill e.g. Review 4–8 wks",
      "tone": "sage"
    }
  ],
  "special_groups": ["Pregnancy, breastfeeding, paediatrics, renal/hepatic, elderly caveats [BNF]"],
  "red_flags": ["Immediate 999 / same-day / 2WW suspected cancer criteria [NICE NG12]"],
  "safety_netting_and_pearls": ["Key safety-net advice, follow-up intervals & conference pearls [Red Whale GEMS]"],
  "sources": ["NICE CKS – ...", "BNF (...)", "Red Whale GEMS"]
}

EXISTING PRESENTATION NOTES:
${existingNotes || '(No existing notes yet — build cleanly from the attached Red Whale GEMS sheet.)'}`;

    const mediaBlock =
      mediaType === 'application/pdf'
        ? {
            type: 'document',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: base64Data,
            },
          }
        : {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: base64Data,
            },
          };

    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: SUMMARY_MODEL,
        max_tokens: 16000,
        messages: [
          {
            role: 'user',
            content: [mediaBlock, { type: 'text', text: promptText }],
          },
        ],
      }),
    });

    if (!claudeRes.ok) {
      const errText = await claudeRes.text();
      let detail = errText;
      try {
        const j = JSON.parse(errText);
        detail = j.error?.message || errText;
      } catch {}
      return NextResponse.json(
        { error: `Claude Sonnet 5.5 error (${claudeRes.status}): ${detail}` },
        { status: 502 }
      );
    }

    const claudeJson = await claudeRes.json();
    const stopReason = claudeJson?.stop_reason || 'unknown';
    const blocks = Array.isArray(claudeJson?.content) ? claudeJson.content : [];
    const blockTypes = blocks.map((b: any) => b?.type || 'unknown').join(',');
    const rawText = blocks
      .filter((b: any) => b?.type === 'text')
      .map((b: any) => b.text || '')
      .join('')
      .trim();

    const parsed = extractAndParseJson(rawText);

    if (!parsed || typeof parsed !== 'object') {
      const snippet = rawText.slice(0, 260).replace(/\s+/g, ' ');
      console.error('[generate-summary-sheet] JSON parse failed', {
        stopReason,
        blockTypes,
        textLen: rawText.length,
        head: rawText.slice(0, 300),
        tail: rawText.slice(-300),
      });
      return NextResponse.json(
        {
          error:
            stopReason === 'max_tokens'
              ? 'Claude response was truncated (hit max_tokens). Try a tighter crop of the Red Whale sheet.'
              : `Could not parse structured Summary Sheet JSON (stop_reason=${stopReason}, types=${blockTypes}, len=${rawText.length}). Preview: "${snippet}"`,
          stop_reason: stopReason,
        },
        { status: 500 }
      );
    }

    const summarySheet = normalizeSummarySheet(parsed);

    const { error: saveErr } = await supabase
      .from('documents')
      .update({
        summary_sheet: summarySheet,
        updated_at: new Date().toISOString(),
      })
      .eq('id', presentationId);

    if (saveErr) {
      if (isMissingColumnError(saveErr)) {
        return NextResponse.json(
          {
            error:
              'Database column `summary_sheet` is missing. Run supabase/migrations/20261230_summary_sheets.sql in your Supabase SQL Editor, then click Generate again.',
            migrationRequired: true,
            summary_sheet: summarySheet,
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: saveErr.message }, { status: 500 });
    }

    return NextResponse.json({ summary_sheet: summarySheet });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to generate summary sheet.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Missing presentation id' }, { status: 400 });
    }
    const supabase = getServerSupabase();
    const { error } = await supabase
      .from('documents')
      .update({ summary_sheet: null })
      .eq('id', id);

    if (error && !isMissingColumnError(error)) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to clear summary sheet' },
      { status: 500 }
    );
  }
}
