import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { requireTrustGuidelineUser } from '@/lib/supabase/authGuard';
import { ANTHROPIC_VERSION, getClaudeApiKey } from '@/lib/claudeClient';
import { GP_HUB_ID } from '@/lib/clinicalTaxonomy';
import {
  SUMMARY_SHEET_MAX_BYTES,
  normalizeSummarySheet,
} from '@/lib/summarySheet';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const CREATE_MODEL = 'claude-sonnet-5-5';
const MAX_VERCEL_SAFE_BYTES = 4.2 * 1024 * 1024;
const PRIVATE_SOURCE_BUCKET = 'red-whale-private';

function getServerSupabase() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !key) {
    throw new Error('Supabase server credentials are not configured.');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function extFromMediaType(mediaType: string): string {
  if (mediaType === 'application/pdf') return 'pdf';
  if (mediaType === 'image/png') return 'png';
  if (mediaType === 'image/webp') return 'webp';
  return 'jpg';
}

function isMissingColumn(err: any, columnName: string): boolean {
  const msg = String(err?.message || err?.details || err || '').toLowerCase();
  return (
    msg.includes(columnName.toLowerCase()) &&
    (msg.includes('does not exist') ||
      msg.includes('could not find') ||
      msg.includes('schema cache'))
  );
}

function extractTaggedBlock(raw: string, tag: string): string | null {
  const re = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = raw.match(re);
  return m?.[1]?.trim() || null;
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
      if (!headingText || /previous\s*\/\s*manual/i.test(headingText)) continue;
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

export async function POST(req: NextRequest) {
  const tStart = Date.now();
  try {
    const contentType = req.headers.get('content-type') || '';
    let title = '';
    let specialty = '';
    let optionalNotes = '';
    let file: File | null = null;

    if (contentType.includes('multipart/form-data')) {
      const fd = await req.formData();
      title = String(fd.get('title') || '').trim();
      specialty = String(fd.get('specialty') || '').trim();
      optionalNotes = String(fd.get('optionalNotes') || '').trim();
      const maybeFile = fd.get('file');
      file = maybeFile instanceof File && maybeFile.size > 0 ? maybeFile : null;
    } else {
      const body = await req.json();
      title = String(body?.title || '').trim();
      specialty = String(body?.specialty || '').trim();
      optionalNotes = String(body?.optionalNotes || '').trim();
    }

    if (!title || title.length < 2) {
      return NextResponse.json(
        { error: 'Please enter a presentation topic name.' },
        { status: 400 }
      );
    }

    title = title.slice(0, 120);
    optionalNotes = optionalNotes.slice(0, 8000);

    let mediaBlock: any = null;
    let mediaType = 'none';
    let fileBuffer: Buffer | null = null;

    if (file) {
      if (file.size > SUMMARY_SHEET_MAX_BYTES) {
        return NextResponse.json({ error: 'File must be under 20 MB.' }, { status: 400 });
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

    const specialtyHint =
      specialty && specialty !== 'auto' ? `Specialty context: ${specialty}.` : 'Specialty context: Auto-detect the best UK RCGP clinical specialty.';

    const promptText = `You are a senior UK GP Trainer creating a brand-new, comprehensive yet scannable clinical presentation page for "${title}".
${specialtyHint}
${mediaBlock ? 'An official Red Whale GEMS reference PDF/image is attached — integrate ALL its key pearls, cut-offs, doses, and decision pathways.' : ''}
${optionalNotes ? `Additional personal/local pearls to weave in seamlessly:\n${optionalNotes}\n` : ''}

OUTPUT FORMAT — return EXACTLY these two XML-wrapped sections and nothing else:

<SUMMARY_JSON>
Valid JSON ONLY (no markdown fences) for our reusable 5-panel Red Whale GEMS-style pastel visual block engine. Choose the BEST 3 to 5 panels in logical reading order from:
1. "assessment_grid" (3–5 header cards + optional "examine_for" + "action_pill")
2. "branching_flowchart" (2–4 nodes with short "branches" + optional "outcome_bar")
3. "stepwise_staircase" (Step 1 → Step 2 → Step 3 → Refer + optional 2-path "fork")
4. "severity_matrix" (ONLY when clinically relevant: "mild" | "severe" | "urgent")
5. "pearls_strip" ("special_groups", "red_flags", "pearls" — ALWAYS include last)
Allowed tones: "sage" | "butter" | "blush" | "blue" | "lavender".
Keep phrases ULTRA-CONCISE (telegraphic, exact numbers & UK BNF doses, no paragraphs).
Schema:
{
  "guideline_tag": "Short UK tag e.g. NICE CKS · BNF / NG...",
  "title": "${title}",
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
}
</SUMMARY_JSON>

<FULL_NOTES_MD>
Write the complete, UK-guideline-current Full Notes in simple Markdown using these exact ## headings (include ## Special Groups if relevant):
## History
## Examination
## Investigations
## Differentials
## Rare / not to miss
## Plan
## Safety-netting
## Follow-up
## When to Refer
Sources: <short single-line list of UK guidelines referenced, e.g. NICE CKS – ... · BNF (...)>

STYLE RULES:
- Use "- " bullets under every ## heading. No nested bullets, no bold ** markers, no URLs, no invented publication dates.
- Reflect current UK NICE CKS, NICE NG, BNF/BNFc, SIGN, and specialty society guidance with exact doses, weight/age cut-offs, monitoring intervals, and 2WW / emergency thresholds.
- Add compact inline citation pills at the end of key bullets: [NICE CKS], [NICE NG...], [BNF], [SIGN ...], [BAD], [RCOG], [UKHSA], ${mediaBlock ? '[Red Whale GEMS], ' : ''}${optionalNotes ? '[Personal / Conference Note], ' : ''}as appropriate.
- NO "Previous / Manual Notes" heading and NO "[Previous · ...]" tags.
</FULL_NOTES_MD>`;

    const contentBlocksPayload: any[] = mediaBlock
      ? [mediaBlock, { type: 'text', text: promptText }]
      : [{ type: 'text', text: promptText }];

    const apiKey = getClaudeApiKey();
    const tClaudeStart = Date.now();
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: CREATE_MODEL,
        max_tokens: 7500,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: contentBlocksPayload }],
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
    const rawText = blocks
      .filter((b: any) => b?.type === 'text')
      .map((b: any) => b.text || '')
      .join('')
      .trim();

    const jsonCandidate = extractTaggedBlock(rawText, 'SUMMARY_JSON') || rawText;
    const parsedSheet = extractAndParseJson(jsonCandidate);
    const summarySheet = parsedSheet ? normalizeSummarySheet(parsedSheet) : null;

    const rawFullNotesMd = extractTaggedBlock(rawText, 'FULL_NOTES_MD') || '';
    const noteBlocks = markdownToBlockNoteBlocks(rawFullNotesMd);

    if (noteBlocks.length < 4) {
      console.error('[create-presentation] incomplete notes output', {
        stopReason,
        noteBlockCount: noteBlocks.length,
        rawLen: rawText.length,
      });
      return NextResponse.json(
        {
          error:
            stopReason === 'max_tokens'
              ? 'Generation hit token limit. Please retry.'
              : 'Could not generate structured Full Notes. Please retry.',
        },
        { status: 500 }
      );
    }

    const docId = crypto.randomUUID();
    let savedSourcePath: string | null = null;
    let sourceFileNotice: string | null = null;

    if (fileBuffer && mediaType !== 'none') {
      const auth = await requireTrustGuidelineUser(req);
      if (!auth) {
        sourceFileNotice =
          'Presentation created. Sign in with Supabase Auth (via /guidelines) to store uploaded PDFs privately.';
      } else {
        const ext = extFromMediaType(mediaType);
        const objectPath = `${docId}/original.${ext}`;
        const { error: uploadErr } = await auth.userClient.storage
          .from(PRIVATE_SOURCE_BUCKET)
          .upload(objectPath, fileBuffer, { contentType: mediaType, upsert: true });
        if (uploadErr) {
          sourceFileNotice = `Presentation created, but private file upload failed: ${uploadErr.message}`;
        } else {
          savedSourcePath = objectPath;
        }
      }
    }

    const supabase = getServerSupabase();
    const now = new Date().toISOString();
    const insertRow: Record<string, any> = {
      id: docId,
      user_id: 'admin-user',
      parent_id: GP_HUB_ID,
      title,
      content: noteBlocks,
      attachments: [],
      is_archived: false,
      is_favorite: false,
      icon: null,
      cover_image: null,
      created_at: now,
      updated_at: now,
    };
    if (summarySheet && summarySheet.panels.length > 0) {
      insertRow.summary_sheet = summarySheet;
    }
    if (savedSourcePath) {
      insertRow.source_file_path = savedSourcePath;
    }

    let { error: insertErr } = await supabase.from('documents').insert(insertRow);

    if (insertErr && savedSourcePath && isMissingColumn(insertErr, 'source_file_path')) {
      delete insertRow.source_file_path;
      sourceFileNotice =
        'Presentation created, but `source_file_path` column is missing. Run supabase/migrations/20261230_red_whale_private.sql in Supabase SQL Editor.';
      const retry = await supabase.from('documents').insert(insertRow);
      insertErr = retry.error;
    }
    if (insertErr && insertRow.summary_sheet && isMissingColumn(insertErr, 'summary_sheet')) {
      delete insertRow.summary_sheet;
      const retry = await supabase.from('documents').insert(insertRow);
      insertErr = retry.error;
    }

    if (insertErr) {
      return NextResponse.json(
        { error: insertErr.message || 'Failed to save new presentation.' },
        { status: 500 }
      );
    }

    console.log('[create-presentation] timing', {
      docId,
      title,
      mediaType,
      noteBlocks: noteBlocks.length,
      panels: summarySheet?.panels.map((p) => p.type) || [],
      claudeMs,
      totalMs: Date.now() - tStart,
      stopReason,
      inputTokens: claudeJson?.usage?.input_tokens ?? null,
      outputTokens: claudeJson?.usage?.output_tokens ?? null,
    });

    return NextResponse.json(
      {
        id: docId,
        title,
        summary_sheet: summarySheet,
        source_file_path: savedSourcePath,
        source_file_notice: sourceFileNotice,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to create presentation.' },
      { status: 500 }
    );
  }
}
