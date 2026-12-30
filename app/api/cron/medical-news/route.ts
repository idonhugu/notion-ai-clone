import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { ANTHROPIC_VERSION, getClaudeApiKey } from '@/lib/claudeClient';
import { GP_HUB_ID, stripEmojis } from '@/lib/clinicalTaxonomy';
import {
  fetchAllUkMedicalFeeds,
  isMissingMedicalNewsTable,
} from '@/lib/medicalNews';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MATCH_MODEL = 'claude-sonnet-5-5';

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

function isAuthorizedCron(req: NextRequest): boolean {
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) {
    // When CRON_SECRET isn't set yet, allow same-origin admin cookie or Vercel cron header in dev
    return req.cookies.get('notion_admin_session')?.value === 'true';
  }
  const auth = req.headers.get('authorization') || '';
  return auth === `Bearer ${secret}`;
}

function extractJsonArray(raw: string): any[] | null {
  const trimmed = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const first = trimmed.indexOf('[');
  const last = trimmed.lastIndexOf(']');
  if (first === -1 || last <= first) return null;
  const candidate = trimmed.slice(first, last + 1).replace(/,(\s*[}\]])/g, '$1');
  try {
    const parsed = JSON.parse(candidate);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function runRadar() {
  const tStart = Date.now();
  const supabase = getServerSupabase();

  // 1. Fetch live UK medical RSS/Atom feeds
  const feedItems = await fetchAllUkMedicalFeeds();
  if (feedItems.length === 0) {
    return NextResponse.json({
      fetched: 0,
      inserted: 0,
      message: 'No RSS items could be fetched right now.',
    });
  }

  // 2. Skip URLs already stored in medical_news
  const { data: existingRows, error: existingErr } = await supabase
    .from('medical_news')
    .select('url');

  if (existingErr && isMissingMedicalNewsTable(existingErr)) {
    return NextResponse.json(
      {
        error:
          'Table `medical_news` does not exist yet. Run supabase/migrations/20261230_medical_news.sql in Supabase SQL Editor.',
        migrationRequired: true,
      },
      { status: 409 }
    );
  }

  const existingUrls = new Set(
    (existingRows || []).map((r: any) => String(r.url || '').toLowerCase())
  );
  const freshItems = feedItems.filter((i) => !existingUrls.has(i.url.toLowerCase()));

  if (freshItems.length === 0) {
    return NextResponse.json({
      fetched: feedItems.length,
      inserted: 0,
      message: 'Already up to date — no new UK guideline items found.',
    });
  }

  // 3. Load compact presentation catalog (titles + optional summary_sheet guideline tag)
  const { data: docs } = await supabase
    .from('documents')
    .select('id, title, summary_sheet')
    .eq('parent_id', GP_HUB_ID)
    .eq('is_archived', false);

  const catalogMap = new Map<string, string>();
  const catalogLines: string[] = [];
  for (const d of docs || []) {
    const cleanTitle = stripEmojis(String(d.title || '')).trim();
    if (!cleanTitle) continue;
    catalogMap.set(d.id, cleanTitle);
    const tag = (d as any)?.summary_sheet?.guideline_tag;
    catalogLines.push(`${d.id} | ${cleanTitle}${tag ? ` [${tag}]` : ''}`);
  }

  const feedSummaryText = freshItems
    .slice(0, 24)
    .map(
      (item, idx) =>
        `[${idx}] (${item.source}) ${item.title}\nDate: ${item.published_at || 'unknown'}\nURL: ${item.url}\nSnippet: ${item.excerpt}`
    )
    .join('\n\n');

  const prompt = `You are a UK GP clinical radar filtering recent UK medical news/guideline feeds for a practising GP & AKT candidate.

Select ONLY genuinely clinically relevant updates for UK primary care (prescribing/MHRA safety alerts, NICE/SIGN/UKHSA guideline changes, immunisations, screening, red flags, clinical practice updates). SKIP pure NHS politics, pay disputes, strike news, or generic hospital admin.

For each relevant item (up to 10 best items):
- "index": the integer [index] from the feed list below
- "summary": ONE crisp, practical GP takeaway line (max 140 chars, plain English, no URLs)
- "matched_doc_ids": array of 0 to 4 exact UUIDs from the PRESENTATIONS list below whose clinical notes could be affected (only match genuinely relevant presentations; return [] if it's general primary care news with no specific topic match).

Return ONLY a valid JSON array (no markdown fences, no commentary):
[{ "index": 0, "summary": "...", "matched_doc_ids": ["uuid"] }]

FEED ITEMS:
${feedSummaryText}

PRESENTATIONS (id | title):
${catalogLines.slice(0, 240).join('\n')}`;

  const apiKey = getClaudeApiKey();
  const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: MATCH_MODEL,
      max_tokens: 2200,
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!claudeRes.ok) {
    const errText = await claudeRes.text();
    return NextResponse.json(
      { error: `Claude Sonnet 5.5 matching failed (${claudeRes.status}): ${errText.slice(0, 240)}` },
      { status: 502 }
    );
  }

  const claudeJson = await claudeRes.json();
  const rawText = (Array.isArray(claudeJson?.content) ? claudeJson.content : [])
    .filter((b: any) => b?.type === 'text')
    .map((b: any) => b.text || '')
    .join('');

  const matches = extractJsonArray(rawText) || [];
  const toInsert: any[] = [];

  for (const m of matches) {
    const idx = Number(m?.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= freshItems.length) continue;
    const item = freshItems[idx];
    if (!item || existingUrls.has(item.url.toLowerCase())) continue;

    const validIds: string[] = Array.isArray(m?.matched_doc_ids)
      ? Array.from(
          new Set<string>(
            m.matched_doc_ids
              .map((id: any) => String(id || '').trim())
              .filter((id: string) => catalogMap.has(id))
          )
        ).slice(0, 4)
      : [];

    const matchedTitles = validIds.map((id) => ({
      id,
      title: catalogMap.get(id) || 'Presentation',
    }));

    const summary = String(m?.summary || item.excerpt || item.title)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 220);

    toInsert.push({
      title: item.title,
      source: item.source,
      url: item.url,
      published_at: item.published_at,
      summary,
      matched_doc_ids: validIds,
      matched_doc_titles: matchedTitles,
      status: 'unread',
    });
    existingUrls.add(item.url.toLowerCase());
  }

  if (toInsert.length > 0) {
    const { error: insertErr } = await supabase
      .from('medical_news')
      .upsert(toInsert, { onConflict: 'url', ignoreDuplicates: true });

    if (insertErr) {
      if (isMissingMedicalNewsTable(insertErr)) {
        return NextResponse.json(
          { error: 'Table `medical_news` missing.', migrationRequired: true },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }
  }

  console.log('[cron/medical-news]', {
    fetched: feedItems.length,
    fresh: freshItems.length,
    inserted: toInsert.length,
    totalMs: Date.now() - tStart,
  });

  return NextResponse.json({
    fetched: feedItems.length,
    fresh: freshItems.length,
    inserted: toInsert.length,
    items: toInsert,
  });
}

// Vercel Cron calls GET
export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return await runRadar();
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Medical news cron failed.' },
      { status: 500 }
    );
  }
}

// Dashboard manual refresh button calls POST
export async function POST(req: NextRequest) {
  const hasSession = req.cookies.get('notion_admin_session')?.value === 'true';
  const hasCronSecret = isAuthorizedCron(req);
  if (!hasSession && !hasCronSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return await runRadar();
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Medical news refresh failed.' },
      { status: 500 }
    );
  }
}
