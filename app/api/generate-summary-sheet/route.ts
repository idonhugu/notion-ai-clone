import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { ANTHROPIC_VERSION, getClaudeApiKey } from '@/lib/claudeClient';
import {
  SUMMARY_SHEET_MAX_BYTES,
  normalizeSummarySheet,
} from '@/lib/summarySheet';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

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
  const tStart = Date.now();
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

    const tDbFetchStart = Date.now();
    const supabase = getServerSupabase();
    const { data: doc, error: docErr } = await supabase
      .from('documents')
      .select('id, title, content')
      .eq('id', presentationId)
      .single();
    const dbFetchMs = Date.now() - tDbFetchStart;

    if (docErr || !doc) {
      return NextResponse.json(
        { error: docErr?.message || 'Presentation not found' },
        { status: 404 }
      );
    }

    const existingNotes = extractNotesPlainText(doc.content || []).slice(0, 8000);
    const apiKey = getClaudeApiKey();

    const promptText = `You are a senior UK GP building a concise, scannable, single-page Summary Sheet for "${doc.title}".

Merge:
1. The attached Red Whale GEMS sheet (extract its flowchart, cut-offs, doses, special groups, red flags).
2. Existing notes below (fold in every unique pearl, dosing detail, and conference note).

Rules:
- Concise & crisp so it fits cleanly on one printable revision sheet:
  * 2–4 assessment_cards (3–4 short bullets each)
  * 3–5 examine_for items
  * 3–6 flowchart_steps (tone: "sage" | "blue" | "butter" | "blush" | "lavender")
  * 2–4 special_groups bullets
  * 3–5 red_flags bullets
  * 3–5 safety_netting_and_pearls bullets
  * 2–5 short source labels (NO URLs, NO invented dates)
- ZERO "Previous / Manual Notes" or "[Previous · ...]" tags.
- Use brief inline tags only where helpful: [NICE CKS], [NICE NG12], [BNF], [BAD], [RCOG], [UKHSA], [Red Whale GEMS], [Personal / Conference Note].
- Return ONLY valid JSON (no markdown fences, no commentary):
{
  "guideline_tag": "e.g. BTS/NICE/SIGN 2024 · NG245",
  "title": "${doc.title}",
  "assessment_cards": [{ "label": "Card Title", "points": ["Concise bullet [NICE CKS]"] }],
  "examine_for": ["Focused bedside sign"],
  "flowchart_steps": [{ "step": 1, "condition": "Node", "threshold": "Cut-off", "action": "Action [BNF]", "doses": ["Dose pill"], "outcome": "Outcome", "tone": "sage" }],
  "special_groups": ["Pregnancy/paeds/renal caveat [BNF]"],
  "red_flags": ["999 / same-day / 2WW [NICE NG12]"],
  "safety_netting_and_pearls": ["Safety net & key pearl [Red Whale GEMS]"],
  "sources": ["NICE CKS – ...", "BNF (...)", "Red Whale GEMS"]
}

EXISTING NOTES:
${existingNotes || '(None yet — build from attached Red Whale sheet.)'}`;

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

    const tClaudeStart = Date.now();
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: SUMMARY_MODEL,
        max_tokens: 3500,
        output_config: {
          effort: 'low',
        },
        messages: [
          {
            role: 'user',
            content: [mediaBlock, { type: 'text', text: promptText }],
          },
        ],
      }),
    });
    const claudeMs = Date.now() - tClaudeStart;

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

    const tDbSaveStart = Date.now();
    const { error: saveErr } = await supabase
      .from('documents')
      .update({
        summary_sheet: summarySheet,
        updated_at: new Date().toISOString(),
      })
      .eq('id', presentationId);
    const dbSaveMs = Date.now() - tDbSaveStart;
    const totalMs = Date.now() - tStart;

    console.log('[generate-summary-sheet] timing', {
      presentationId,
      mediaType,
      fileBytes: file.size,
      dbFetchMs,
      claudeMs,
      dbSaveMs,
      totalMs,
      stopReason,
      inputTokens: claudeJson?.usage?.input_tokens ?? null,
      outputTokens: claudeJson?.usage?.output_tokens ?? null,
    });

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
