export interface MedicalNewsMatchedDoc {
  id: string;
  title: string;
}

export interface MedicalNewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  published_at: string | null;
  summary: string;
  matched_doc_ids: string[];
  matched_doc_titles: MedicalNewsMatchedDoc[];
  status: 'unread' | 'dismissed' | 'applied';
  created_at?: string;
}

export interface RawFeedItem {
  title: string;
  source: string;
  url: string;
  published_at: string | null;
  excerpt: string;
}

export const UK_MEDICAL_FEEDS: Array<{ source: string; url: string; maxItems: number }> = [
  {
    source: 'MHRA',
    url: 'https://www.gov.uk/drug-safety-update.atom',
    maxItems: 10,
  },
  {
    source: 'Pulse',
    url: 'https://www.pulsetoday.co.uk/feed/',
    maxItems: 12,
  },
  {
    source: 'UKHSA',
    url: 'https://www.gov.uk/government/organisations/uk-health-security-agency.atom',
    maxItems: 8,
  },
  {
    source: 'BMJ',
    url: 'https://www.bmj.com/rss/recent.xml',
    maxItems: 8,
  },
];

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const n = parseInt(num, 10);
      return Number.isFinite(n) ? String.fromCharCode(n) : '';
    })
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTagValue(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m?.[1] ? decodeXmlEntities(m[1]) : '';
}

function getAtomLink(block: string): string {
  const alt = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i);
  if (alt?.[1]) return alt[1].trim();
  const any = block.match(/<link[^>]*href=["']([^"']+)["']/i);
  if (any?.[1]) return any[1].trim();
  return getTagValue(block, 'link');
}

export function parseFeedXml(xml: string, source: string, maxItems = 10): RawFeedItem[] {
  const items: RawFeedItem[] = [];
  const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);

  const pattern = isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi;
  const blocks = xml.match(pattern) || [];

  for (const block of blocks.slice(0, maxItems)) {
    const title = getTagValue(block, 'title');
    const url = isAtom ? getAtomLink(block) : getTagValue(block, 'link');
    const rawDate =
      getTagValue(block, 'updated') ||
      getTagValue(block, 'published') ||
      getTagValue(block, 'pubDate') ||
      getTagValue(block, 'dc:date');
    const excerpt = (
      getTagValue(block, 'summary') ||
      getTagValue(block, 'description') ||
      getTagValue(block, 'content')
    ).slice(0, 320);

    if (!title || !url || !/^https?:\/\//i.test(url)) continue;

    let publishedAt: string | null = null;
    if (rawDate) {
      const parsed = Date.parse(rawDate);
      if (Number.isFinite(parsed)) {
        publishedAt = new Date(parsed).toISOString();
      }
    }

    items.push({
      title: title.slice(0, 200),
      source,
      url: url.trim(),
      published_at: publishedAt,
      excerpt,
    });
  }

  return items;
}

export async function fetchAllUkMedicalFeeds(): Promise<RawFeedItem[]> {
  const results = await Promise.allSettled(
    UK_MEDICAL_FEEDS.map(async (feed) => {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'LakshaGPWorkplace/1.0 (+https://gp4me.vercel.app)' },
        signal: AbortSignal.timeout(7000),
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const xml = await res.text();
      return parseFeedXml(xml, feed.source, feed.maxItems);
    })
  );

  const seenUrls = new Set<string>();
  const combined: RawFeedItem[] = [];
  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    for (const item of r.value) {
      const key = item.url.toLowerCase();
      if (seenUrls.has(key)) continue;
      seenUrls.add(key);
      combined.push(item);
    }
  }

  combined.sort((a, b) => {
    const ta = a.published_at ? Date.parse(a.published_at) : 0;
    const tb = b.published_at ? Date.parse(b.published_at) : 0;
    return tb - ta;
  });

  return combined.slice(0, 32);
}

export function isMissingMedicalNewsTable(err: any): boolean {
  const msg = String(err?.message || err?.details || err?.code || '').toLowerCase();
  return (
    msg.includes('pgrst205') ||
    (msg.includes('medical_news') &&
      (msg.includes('does not exist') ||
        msg.includes('could not find') ||
        msg.includes('schema cache')))
  );
}
