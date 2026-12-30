import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { requireTrustGuidelineUser } from '@/lib/supabase/authGuard';
import { ANTHROPIC_VERSION, getClaudeApiKey } from '@/lib/claudeClient';
import {
  SUMMARY_SHEET_MAX_BYTES,
  normalizeSummarySheet,
} from '@/lib/summarySheet';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const SUMMARY_MODEL = 'claude-sonnet-5-5';
const MAX_VERCEL_SAFE_BYTES = 4.2 * 1024 * 1024;
const PRIVATE_SOURCE_BUCKET = 'red-whale-private';

function extFromMediaType(mediaType: string): string {
  if (mediaType === 'application/pdf') return 'pdf';
  if (mediaType === 'image/png') return 'png';
  if (mediaType === 'image/webp') return 'webp';
  return 'jpg';
}

function isMissingSourceColumnError(err: any): boolean {
  const msg = String(err?.message || err?.details || err || '').toLowerCase();
  return (
    msg.includes('source_file_path') &&
    (msg.includes('does not exist') ||
      msg.includes('could not find') ||
      msg.includes('schema cache'))
  );
}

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

function markdownToBlockNoteBlocks(markdown: string): any[] {
  const blocks: any[] = [];
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === '```' || line === '```markdown') continue;

    if (/^#{1,3}\s+/.test(line)) {
      const headingText = line
        .replace(/^#{1,3}\s+/, '')
        .replace(/\*\*/g, '')
        .trim();
      if (!headingText) continue;
      // Never emit a legacy "Previous / Manual Notes" heading
      if (/previous\s*\/\s*manual/i.test(headingText)) continue;
      blocks.push({
        id: crypto.randomUUID(),
        type: 'heading',
        props: {
          level: 2,
          textColor: 'default',
          isToggleable: false,
          textAlignment: 'left',
          backgroundColor: 'default',
        },
        content: [{ type: 'text', text: headingText, styles: {} }],
        children: [],
      });
      continue;
    }

    if (/^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      const itemText = line
        .replace(/^[-*•]\s+/, '')
        .replace(/^\d+[.)]\s+/, '')
        .replace(/^\[Previous\s*·[^\]]*\]\s*/i, '')
        .replace(/\*\*/g, '')
        .trim();
      if (!itemText) continue;
      blocks.push({
        id: crypto.randomUUID(),
        type: 'bulletListItem',
        props: {
          textColor: 'default',
          textAlignment: 'left',
          backgroundColor: 'default',
        },
        content: [{ type: 'text', text: itemText, styles: {} }],
        children: [],
      });
      continue;
    }

    // Paragraph (e.g. Sources: line or brief intro)
    const paraText = line.replace(/\*\*/g, '').trim();
    if (!paraText) continue;
    blocks.push({
      id: crypto.randomUUID(),
      type: 'paragraph',
      props: {
        textColor: 'default',
        textAlignment: 'left',
        backgroundColor: 'default',
      },
      content: [{ type: 'text', text: paraText, styles: {} }],
      children: [],
    });
  }

  return blocks;
}

function extractTaggedBlock(raw: string, tag: string): string | null {
  const re = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = raw.match(re);
  return m?.[1]?.trim() || null;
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
    if (b.type === 'heading') lines.push(`\n## ${text}`);
    else if (b.type === 'bulletListItem') lines.push(`- ${text}`);
    else if (b.type === 'quote') lines.push(`> ${text}`);
    else lines.push(text);
  }
  return lines.join('\n').trim();
}

function extractAndParseJson(rawText: string): any {
  const attempts: string[] = [];
  const trimmed = rawText.trim();
  attempts.push(trimmed);

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) attempts.push(fenceMatch[1].trim());

  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  attempts.push(stripped);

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
    try {
      return JSON.parse(candidate.replace(/,(\s*[}\]])/g, '$1'));
    } catch {}
  }

  // Salvage truncated JSON cleanly
  if (firstBrace !== -1) {
    let partial = stripped
      .slice(firstBrace)
      .replace(/,(\s*)$/, '')
      .replace(/,\s*"[^"]*"?\s*:?\s*[^,}\]]*$/, '');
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
    while (stack.length > 0) partial += stack.pop();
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
    let { data, error } = await supabase
      .from('documents')
      .select('summary_sheet, source_file_path')
      .eq('id', id)
      .single();

    if (error && isMissingSourceColumnError(error)) {
      const fallback = await supabase
        .from('documents')
        .select('summary_sheet')
        .eq('id', id)
        .single();
      if (fallback.error) {
        if (isMissingColumnError(fallback.error)) {
          return NextResponse.json({
            summary_sheet: null,
            source_file_path: null,
            migrationRequired: true,
          });
        }
        return NextResponse.json({ error: fallback.error.message }, { status: 500 });
      }
      return NextResponse.json({
        summary_sheet: fallback.data?.summary_sheet
          ? normalizeSummarySheet(fallback.data.summary_sheet)
          : null,
        source_file_path: null,
        migrationRequired: false,
      });
    }

    if (error) {
      if (isMissingColumnError(error)) {
        return NextResponse.json({
          summary_sheet: null,
          source_file_path: null,
          migrationRequired: true,
        });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      summary_sheet: data?.summary_sheet ? normalizeSummarySheet(data.summary_sheet) : null,
      source_file_path: (data as any)?.source_file_path || null,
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
    const maybeFile = formData.get('file');
    const file = maybeFile instanceof File && maybeFile.size > 0 ? maybeFile : null;

    if (!presentationId) {
      return NextResponse.json({ error: 'Missing presentationId' }, { status: 400 });
    }

    let mediaBlock: any = null;
    let mediaType = 'notes-only';
    let fileBytes = 0;
    let fileBuffer: Buffer | null = null;

    if (file) {
      if (file.size > SUMMARY_SHEET_MAX_BYTES) {
        return NextResponse.json(
          { error: 'File must be under 20 MB.' },
          { status: 400 }
        );
      }
      if (file.size > MAX_VERCEL_SAFE_BYTES) {
        return NextResponse.json(
          {
            error: `File is ${(file.size / (1024 * 1024)).toFixed(
              1
            )} MB (exceeds Vercel's ~4.5 MB limit). Upload a smaller image or screenshot.`,
          },
          { status: 413 }
        );
      }

      const lower = file.name.toLowerCase();
      if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
        mediaType = 'application/pdf';
      } else if (file.type === 'image/png' || lower.endsWith('.png')) {
        mediaType = 'image/png';
      } else if (
        file.type === 'image/jpeg' ||
        file.type === 'image/jpg' ||
        lower.endsWith('.jpg') ||
        lower.endsWith('.jpeg')
      ) {
        mediaType = 'image/jpeg';
      } else if (file.type === 'image/webp' || lower.endsWith('.webp')) {
        mediaType = 'image/webp';
      } else {
        return NextResponse.json(
          { error: 'Unsupported file type. Upload a PNG, JPG, WEBP, or PDF.' },
          { status: 400 }
        );
      }

      fileBytes = file.size;
      fileBuffer = Buffer.from(await file.arrayBuffer());
      const base64Data = fileBuffer.toString('base64');
      mediaBlock =
        mediaType === 'application/pdf'
          ? {
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: base64Data },
            }
          : {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64Data },
            };
    }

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

    const existingNotes = extractNotesPlainText(doc.content || []).slice(
      0,
      mediaBlock ? 16000 : 8000
    );
    const apiKey = getClaudeApiKey();

    const jsonSchemaHint = `{
  "guideline_tag": "Short UK tag e.g. NICE CKS · BNF / NG245",
  "title": "${doc.title}",
  "subtitle": "Ultra-short 1-line clinical tagline",
  "panels": [
    {
      "type": "assessment_grid",
      "title": "Assessment",
      "cards": [{ "label": "Symptoms", "points": ["Telegraphic bullet [NICE CKS]"], "tone": "sage" }],
      "examine_for": ["Sign 1", "Sign 2"],
      "action_pill": "Short action"
    },
    {
      "type": "branching_flowchart",
      "title": "Diagnostic / Triage Pathway",
      "nodes": [{
        "title": "Initial Test",
        "threshold": "Cut-off",
        "tone": "blue",
        "branches": [
          { "label": "If positive", "detail": "Short action [NICE CKS]", "tone": "sage" },
          { "label": "If normal", "detail": "Next step", "tone": "butter" }
        ],
        "outcome_bar": { "label": "Confirmed", "tone": "sage" }
      }]
    },
    {
      "type": "stepwise_staircase",
      "title": "Stepwise Management",
      "steps": [{ "step": 1, "label": "First-line", "action": "Short Rx [BNF]", "doses": ["Drug + dose"], "badge": "Review 4w", "tone": "sage" }],
      "fork": { "title": "Alternative / Special Pathway", "paths": [{ "label": "Paeds / Alt", "items": ["Short item"], "tone": "lavender" }] }
    },
    {
      "type": "severity_matrix",
      "title": "Severity Assessment",
      "columns": [
        { "tier": "mild", "label": "Mild / Moderate", "criteria": ["..."], "observations": ["..."], "management": ["..."] },
        { "tier": "severe", "label": "Severe", "criteria": ["..."], "observations": ["..."], "management": ["..."] },
        { "tier": "urgent", "label": "Life-threatening / Urgent", "criteria": ["..."], "observations": ["..."], "management": ["..."] }
      ]
    },
    {
      "type": "pearls_strip",
      "special_groups": ["Pregnancy/paeds/renal [BNF]"],
      "red_flags": ["999 / 2WW [NICE NG12]"],
      "pearls": ["Safety-net & key pearl"]
    }
  ],
  "sources": ["NICE CKS – ...", "BNF (...)"${mediaBlock ? ', "Red Whale GEMS"' : ''}]
}`;

    const promptText = mediaBlock
      ? `You are a senior UK GP updating BOTH a 1-page Red Whale GEMS-style visual Summary Sheet AND the topic's Full Notes for "${doc.title}".

Inputs: (1) Attached Red Whale GEMS sheet + (2) existing Supabase Full Notes below. Merge and deduplicate BOTH.

OUTPUT FORMAT — return EXACTLY these two XML-wrapped sections and nothing else:

<SUMMARY_JSON>
Valid JSON ONLY (no markdown fences) choosing the BEST 3 to 5 panels in logical reading order from:
1. "assessment_grid" (3–5 header cards + optional "examine_for" + "action_pill")
2. "branching_flowchart" (2–4 nodes with short "branches" + optional "outcome_bar")
3. "stepwise_staircase" (Step 1 → Step 2 → Step 3 → Refer + optional 2-path "fork")
4. "severity_matrix" (ONLY when clinically relevant: "mild" | "severe" | "urgent")
5. "pearls_strip" ("special_groups", "red_flags", "pearls" — ALWAYS include last)
Allowed tones: "sage" | "butter" | "blush" | "blue" | "lavender".
Keep Summary Sheet phrases ULTRA-CONCISE (telegraphic, exact numbers/doses, no paragraphs).
Schema:
${jsonSchemaHint}
</SUMMARY_JSON>

<FULL_NOTES_MD>
Return the complete, cleanly merged and deduplicated Full Notes in simple Markdown using these exact ## headings (omit a heading only if empty; add ## Special Groups if clinically helpful):
## History
## Examination
## Investigations
## Differentials
## Rare / not to miss
## Plan
## Safety-netting
## Follow-up
## When to Refer
Sources: <short single-line list of guidelines referenced, e.g. NICE CKS – ... · BNF (...) · Red Whale GEMS>

MERGE RULES FOR FULL NOTES:
- Use "- " bullets under every ## heading. No nested bullets, no bold ** markers, no URLs, no invented publication dates.
- PRESERVE EVERY unique clinical pearl, conference note, personal note, UK guideline reference, exact threshold, and dose from the EXISTING NOTES.
- WEAVE IN all new clinical pearls, cut-offs, doses, monitoring rules, and decision steps from the attached Red Whale GEMS sheet directly into the matching sections above.
- Deduplicate overlapping points cleanly — state each point once in the right place.
- NO "Previous / Manual Notes" heading and NO "[Previous · ...]" tags anywhere.
- Add brief inline citation pills at the end of key bullets where helpful: [Red Whale GEMS], [NICE CKS], [NICE NG...], [SIGN ...], [BNF], [BAD], [RCOG], [UKHSA], [Personal / Conference Note].
</FULL_NOTES_MD>

EXISTING NOTES:
${existingNotes || '(None yet — build concisely from current UK guidance & attached sheet.)'}`
      : `You are a senior UK GP designing a 1-page Red Whale GEMS-style visual Summary Sheet for "${doc.title}".

Input: Existing Supabase notes below. Distil into the sharpest dynamic visual panels using current UK guidance (NICE CKS / NICE NG / BNF / specialty societies).

Choose the BEST 3 to 5 panels in logical reading order from these 5 panel types:
1. "assessment_grid": 3–5 compact side-by-side header cards + optional horizontal "examine_for" + right-hand "action_pill".
2. "branching_flowchart": decision tree for diagnosis/triage with 2–4 nodes, short "branches" ("If yes"/"If no"/"If normal"), and vertical "outcome_bar" ("Confirmed"/"Refer 2WW").
3. "stepwise_staircase": horizontal escalation flow (Step 1 → Step 2 → Step 3 → Refer) with optional 2-path "fork" (e.g. Adults vs Children, First-line vs Alternative).
4. "severity_matrix": 3-column comparison ONLY when clinically relevant with tiers "mild" | "severe" | "urgent".
5. "pearls_strip": footer callouts with "special_groups", "red_flags", and "pearls" (ALWAYS include this panel last).

STYLE RULES:
- ULTRA-CONCISE telegraphic phrases — exact numbers, thresholds & UK BNF doses, NO paragraphs!
- Weave in unique conference/personal pearls inline — ZERO "Previous / Manual Notes" or "[Previous · ...]" tags.
- Use brief citation pills where helpful: [NICE CKS], [NICE NG12], [BNF], [BAD], [RCOG], [UKHSA], [Personal / Conference Note].
- Allowed tones: "sage" | "butter" | "blush" | "blue" | "lavender".
- NO URLs, NO invented publication dates.

Return ONLY valid JSON matching this schema (no markdown fences, no commentary):
${jsonSchemaHint}

EXISTING NOTES:
${existingNotes || '(None yet — build concisely from current UK guidance.)'}`;

    const contentBlocks: any[] = mediaBlock
      ? [mediaBlock, { type: 'text', text: promptText }]
      : [{ type: 'text', text: promptText }];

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
        max_tokens: mediaBlock ? 7500 : 3800,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: contentBlocks }],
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

    const jsonCandidate = mediaBlock
      ? extractTaggedBlock(rawText, 'SUMMARY_JSON') || rawText
      : rawText;
    const parsed = extractAndParseJson(jsonCandidate);

    const rawFullNotesMd = mediaBlock
      ? extractTaggedBlock(rawText, 'FULL_NOTES_MD')
      : null;
    const candidateBlocks = rawFullNotesMd
      ? markdownToBlockNoteBlocks(rawFullNotesMd)
      : [];
    const headingCount = candidateBlocks.filter((b) => b.type === 'heading').length;
    const updatedContentBlocks =
      candidateBlocks.length >= 6 && headingCount >= 2 ? candidateBlocks : null;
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
              ? 'Claude output hit max_tokens. Try refreshing or cropping the uploaded sheet.'
              : `Could not parse Summary Sheet JSON (stop_reason=${stopReason}, types=${blockTypes}). Preview: "${snippet}"`,
          stop_reason: stopReason,
        },
        { status: 500 }
      );
    }

    const summarySheet = normalizeSummarySheet(parsed);
    if (summarySheet.panels.length === 0) {
      return NextResponse.json(
        { error: 'Summary Sheet returned no usable visual panels. Please retry.' },
        { status: 500 }
      );
    }

    // Optionally archive uploaded original file in private single-user bucket
    let savedSourcePath: string | null = null;
    let sourceFileNotice: string | null = null;

    if (fileBuffer && mediaType !== 'notes-only') {
      const auth = await requireTrustGuidelineUser(req);
      if (!auth) {
        sourceFileNotice =
          'Summary Sheet saved. Sign in with Supabase Auth (via /guidelines) to also store the original PDF/image privately.';
      } else {
        const safeDocId = presentationId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
        const ext = extFromMediaType(mediaType);
        const objectPath = `${safeDocId}/original.${ext}`;
        try {
          // Remove any previous original.* files in other extensions for this presentation
          const { data: existingFiles } = await auth.userClient.storage
            .from(PRIVATE_SOURCE_BUCKET)
            .list(safeDocId);
          if (existingFiles && existingFiles.length > 0) {
            const stale = existingFiles
              .filter((f) => f.name && f.name.startsWith('original.') && `${safeDocId}/${f.name}` !== objectPath)
              .map((f) => `${safeDocId}/${f.name}`);
            if (stale.length > 0) {
              await auth.userClient.storage.from(PRIVATE_SOURCE_BUCKET).remove(stale);
            }
          }

          const { error: uploadErr } = await auth.userClient.storage
            .from(PRIVATE_SOURCE_BUCKET)
            .upload(objectPath, fileBuffer, {
              contentType: mediaType,
              upsert: true,
            });

          if (uploadErr) {
            console.warn('[generate-summary-sheet] private source upload failed:', uploadErr.message);
            sourceFileNotice = `Summary Sheet saved, but private original storage failed: ${uploadErr.message}`;
          } else {
            savedSourcePath = objectPath;
          }
        } catch (upErr: any) {
          console.warn('[generate-summary-sheet] private source upload exception:', upErr?.message);
          sourceFileNotice = `Summary Sheet saved, but private original could not be stored: ${upErr?.message || 'Storage error'}`;
        }
      }
    }

    const tDbSaveStart = Date.now();
    const updatePayload: Record<string, any> = {
      summary_sheet: summarySheet,
      updated_at: new Date().toISOString(),
    };
    if (savedSourcePath) {
      updatePayload.source_file_path = savedSourcePath;
    }
    if (updatedContentBlocks) {
      updatePayload.content = updatedContentBlocks;
    }

    let { error: saveErr } = await supabase
      .from('documents')
      .update(updatePayload)
      .eq('id', presentationId);

    // If source_file_path column hasn't been added yet, still save summary_sheet + content cleanly
    if (saveErr && savedSourcePath && isMissingSourceColumnError(saveErr)) {
      sourceFileNotice =
        'Original file uploaded privately, but `documents.source_file_path` column is missing. Run supabase/migrations/20261230_red_whale_private.sql in Supabase SQL Editor.';
      savedSourcePath = null;
      const fallbackPayload: Record<string, any> = {
        summary_sheet: summarySheet,
        updated_at: new Date().toISOString(),
      };
      if (updatedContentBlocks) {
        fallbackPayload.content = updatedContentBlocks;
      }
      const retry = await supabase
        .from('documents')
        .update(fallbackPayload)
        .eq('id', presentationId);
      saveErr = retry.error;
    }

    const dbSaveMs = Date.now() - tDbSaveStart;
    const totalMs = Date.now() - tStart;

    console.log('[generate-summary-sheet] timing', {
      presentationId,
      mediaType,
      fileBytes,
      savedSourcePath,
      notesMerged: Boolean(updatedContentBlocks),
      mergedBlockCount: updatedContentBlocks?.length ?? 0,
      panels: summarySheet.panels.map((p) => p.type),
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
              'Database column `summary_sheet` is missing. Run supabase/migrations/20261230_summary_sheets.sql in Supabase SQL Editor.',
            migrationRequired: true,
            summary_sheet: summarySheet,
            updated_content: updatedContentBlocks,
            notes_merged: Boolean(updatedContentBlocks),
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: saveErr.message }, { status: 500 });
    }

    return NextResponse.json({
      summary_sheet: summarySheet,
      updated_content: updatedContentBlocks,
      notes_merged: Boolean(updatedContentBlocks),
      source_file_path: savedSourcePath,
      source_file_notice: sourceFileNotice,
    });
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
