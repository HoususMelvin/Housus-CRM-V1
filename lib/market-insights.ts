import { XMLParser } from 'fast-xml-parser';

export type InsightItem = {
  id: string;
  title: string;
  source: string;
  url?: string;
  publishedAt: string;
  featured?: boolean;
};

export const INSIGHT_KEYWORDS = [
  'property', 'real estate', 'housing', 'home price', 'mortgage', 'opr',
  'overnight policy rate', 'bank negara', 'interest rate', 'rental',
  'condo', 'apartment', 'landed', 'developer', 'launch',
];

const FEEDS: { url: string; source: string }[] = [
  { url: 'https://www.malaysiakini.com/rss/en/news.rss', source: 'Malaysiakini' },
  { url: 'https://www.freemalaysiatoday.com/feed/', source: 'Free Malaysia Today' },
  { url: 'https://www.channelnewsasia.com/rssfeeds/8395986', source: 'Channel News Asia' },
];

const HOUSUS_JOURNAL_ENTRY: InsightItem = {
  id: 'housus-journal-1',
  title: 'What First-Time Buyers Ask Us Most',
  source: 'Housus Journal',
  publishedAt: new Date().toISOString(),
  featured: true,
};

export function parseFeedXml(xml: string, source: string): InsightItem[] {
  const parser = new XMLParser();
  const doc = parser.parse(xml);
  const rawItems = doc?.rss?.channel?.item;
  const items = rawItems ? (Array.isArray(rawItems) ? rawItems : [rawItems]) : [];
  return items.map((item: Record<string, unknown>, i: number) => ({
    id: `${source}-${i}`,
    title: String(item.title ?? ''),
    source,
    url: item.link ? String(item.link) : undefined,
    publishedAt: item.pubDate ? new Date(String(item.pubDate)).toISOString() : new Date().toISOString(),
  }));
}

export function filterRelevantItems<T extends { title: string }>(items: T[], keywords: string[]): T[] {
  const lowerKeywords = keywords.map((k) => k.toLowerCase());
  return items.filter((item) => {
    const haystack = item.title.toLowerCase();
    return lowerKeywords.some((k) => haystack.includes(k));
  });
}

export async function fetchInsights(): Promise<InsightItem[]> {
  const results = await Promise.allSettled(
    FEEDS.map(async ({ url, source }) => {
      const res = await fetch(url, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`Feed ${source} returned ${res.status}`);
      const xml = await res.text();
      return parseFeedXml(xml, source);
    })
  );

  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`Feed ${FEEDS[i].source} failed:`, r.reason);
  });

  const items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  const relevant = filterRelevantItems(items, INSIGHT_KEYWORDS);
  return [HOUSUS_JOURNAL_ENTRY, ...relevant].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}
