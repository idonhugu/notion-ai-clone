import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { ANTHROPIC_VERSION, getClaudeApiKey } from '@/lib/claudeClient';
import { normalizeSummarySheet } from '@/lib/summarySheet';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const DIFF_MODEL = 'claude-sonnet-5-5';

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
    else lines.push(text);
  }
  return lines.join('\n').trim();
}

function extractTaggedBlock(raw: string, tag: string): string | null {
  const re = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = raw.match(re);
  return m?.[1]?.trim() || null;
}

function extractJson(raw: string): any {
  const stripped = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const first = stripped.indexOf('{');
  const last = stripped.lastIndexOf('}');
  if (first === -1 || last <= first) return null;
  try {
    return JSON.parse(stripped.slice(first, last + 1).replace(/,(\s*[}\]])/g, '$1'));
  } catch {
    return null;
  }
}

function markdownToBlockNoteBlocks(markdown: string): any[] {
  const blocks: any[] = [];
  for (const rawLine of markdown.replace(/\r\n/g, '\n').split('\n')) {
    const line = rawLine.trim();
    if (!line || line === '```' || line === '```markdown') continue;
    if (/^#{1,3}\s+/.test(line)) {
      const text = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '').trim();
      if (!text || /previous\s*\/\s*manual/i.test(text)) continue;
      blocks.push({
        id: crypto.randomUUID(),
        type: 'heading',
        props: { level: 2, textColor: 'default', isToggleable: false, textAlignment: 'left', backgroundColor: 'default' },
        content: [{ type: 'text', text, styles: {} }],
        children: [],
      });
    } else if (/^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      const text = line.replace(/^[-*•]\s+/, '').replace(/^\d+[.)]\s+/, '').replace(/\*\*/g, '').trim();
      if (!text) continue;
      blocks.push({
        id: crypto.randomUUID(),
        type: 'bulletListItem',
        props: { textColor: 'default', textAlignment: 'left', backgroundColor: 'default' },
        content: [{ type: 'text', text, styles: {} }],
        children: [],
      });
    } else {
      const text = line.replace(/\*\*/g, '').trim();
      if (!text) continue;
      blocks.push({
        id: crypto.randomUUID(),
        type: 'paragraph',
        props: { textColor: 'default', textAlignment: 'left', backgroundColor: 'default' },
        content: [{ type: 'text', text, styles: {} }],
        children: [],
      });
    }
  }
  return blocks;
}

/**
 * POST: Draft proposed diff into Full Notes + Summary Sheet WITHOUT saving to DB.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const newsId = String(body?.newsId || '').trim();
    const docId = String(body?.docId || '').trim();

    if (!newsId || !docId) {
      return NextResponse.json({ error: 'newsId and docId are required.' }, { status: 400 });
    }

    const supabase = getServerSupabase();
    const [{ data: newsItem, error: nErr }, { data: doc, error: dErr }] = await Promise.all([
      supabase
        .from('medical_news')
        .select('id, title, source, url, published_at, summary')
        .eq('id', newsId)
        .single(),
      supabase
        .from('documents')
        .select('id, title, content, summary_sheet')
        .eq('id', docId)
        .single(),
    ]);

    if (nErr || !newsItem) {
      return NextResponse.json({ error: 'News item not found.' }, { status: 404 });
    }
    if (dErr || !doc) {
      return NextResponse.json({ error: 'Presentation not found.' }, { status: 404 });
    }

    const existingNotes = extractNotesPlainText(doc.content || []).slice(0, 14000);
    const hasExistingSheet = Boolean(doc.summary_sheet);

    const prompt = `You are a senior UK GP Trainer preparing a PROPOSED guideline update diff (DO NOT remove any existing unique clinical pearls or personal notes) for "${doc.title}".

NEW UK GUIDELINE / SAFETY ALERT:
- Source: ${newsItem.source}
- Headline: ${newsItem.title}
- Summary: ${newsItem.summary}
- Published: ${newsItem.published_at || 'Recent'}

OUTPUT FORMAT — return EXACTLY these XML-wrapped sections and nothing else:

<DIFF_JSON>
{
  "change_summary": ["Crisp bullet explaining what changed and why [source]"],
  "changes": [
    {
      "section": "Plan",
      "action": "add",
      "before": null,
      "after": "Exact concise new bullet to insert [${newsItem.source}]"
    }
  ],
  "updated_summary_sheet": ${hasExistingSheet ? `{
    "guideline_tag": "Updated short tag",
    "title": "${doc.title}",
    "subtitle": "Updated 1-line tagline",
    "panels": [ ...updated panels keeping the exact same 5-panel schema: assessment_grid | branching_flowchart | stepwise_staircase | severity_matrix | pearls_strip... ],
    "sources": ["..."]
  }` : 'null'}
}
</DIFF_JSON>

<FULL_NOTES_MD>
Return the complete updated Full Notes in clean Markdown using exact ## headings (History, Examination, Investigations, Differentials, Rare / not to miss, Plan, Safety-netting, Follow-up, When to Refer, plus Sources: line). Preserve ALL existing unique bullets/pearls and weave in the new alert cleanly with [${newsItem.source}] citation pill. No nested bullets, no bold ** markers, no URLs, no "Previous / Manual Notes".
</FULL_NOTES_MD>

EXISTING SUMMARY SHEET JSON:
${hasExistingSheet ? JSON.stringify(doc.summary_sheet).slice(0, 6000) : '(none)'}

EXISTING FULL NOTES:
${existingNotes || '(none)'}`;

    const apiKey = getClaudeApiKey();
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: DIFF_MODEL,
        max_tokens: 6500,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!claudeRes.ok) {
      const errText = await claudeRes.text();
      return NextResponse.json(
        { error: `Claude Sonnet 5.5 error (${claudeRes.status}): ${errText.slice(0, 240)}` },
        { status: 502 }
      );
    }

    const claudeJson = await claudeRes.json();
    const rawText = (Array.isArray(claudeJson?.content) ? claudeJson.content : [])
      .filter((b: any) => b?.type === 'text')
      .map((b: any) => b.text || '')
      .join('');

    const diffRaw = extractTaggedBlock(rawText, 'DIFF_JSON') || rawText;
    const diffObj = extractJson(diffRaw) || {};
    const notesMd = extractTaggedBlock(rawText, 'FULL_NOTES_MD') || '';
    const updatedContent = notesMd ? markdownToBlockNoteBlocks(notesMd) : [];

    const updatedSheet = diffObj?.updated_summary_sheet
      ? normalizeSummarySheet(diffObj.updated_summary_sheet)
      : null;

    return NextResponse.json({
      news: newsItem,
      docTitle: doc.title,
      change_summary: Array.isArray(diffObj?.change_summary) ? diffObj.change_summary : [],
      changes: Array.isArray(diffObj?.changes) ? diffObj.changes : [],
      updated_content: updatedContent.length >= 4 ? updatedContent : null,
      updated_summary_sheet: updatedSheet && updatedSheet.panels.length > 0 ? updatedSheet : null,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Could not draft update proposal.' },
      { status: 500 }
    );
  }
}

/**
 * PUT: One-click approval — saves the reviewed Full Notes + Summary Sheet to Supabase
 * and marks the medical_news item as 'applied'.
 */
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const newsId = String(body?.newsId || '').trim();
    const docId = String(body?.docId || '').trim();
    const updatedContent = Array.isArray(body?.updated_content) ? body.updated_content : null;
    const updatedSheet = body?.updated_summary_sheet
      ? normalizeSummarySheet(body.updated_summary_sheet)
      : null;

    if (!newsId || !docId) {
      return NextResponse.json({ error: 'newsId and docId are required.' }, { status: 400 });
    }
    if (!updatedContent && !updatedSheet) {
      return NextResponse.json({ error: 'Nothing to apply.' }, { status: 400 });
    }

    const supabase = getServerSupabase();
    const patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updatedContent && updatedContent.length >= 4) {
      patch.content = updatedContent;
    }
    if (updatedSheet && updatedSheet.panels.length > 0) {
      patch.summary_sheet = updatedSheet;
    }

    const { error: docErr } = await supabase
      .from('documents')
      .update(patch)
      .eq('id', docId);

    if (docErr) {
      return NextResponse.json({ error: docErr.message }, { status: 500 });
    }

    await supabase
      .from('medical_news')
      .update({ status: 'applied' })
      .eq('id', newsId);

    return NextResponse.json({ ok: true, docId, newsId });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to apply approved update.' },
      { status: 500 }
    );
  }
}
