import { XMLParser } from 'fast-xml-parser';

export type InsightItem = {
  id: string;
  title: string;
  description?: string;
  source: string;
  url?: string;
  publishedAt: string;
  featured?: boolean;
};

export const INSIGHT_KEYWORDS = [
  'property', 'real estate', 'housing', 'home price', 'house price', 'mortgage', 'opr',
  'overnight policy rate', 'bank negara', 'interest rate', 'rental', 'rent',
  'condo', 'apartment', 'landed', 'developer', 'project launch', 'construction',
  'infrastructure', 'inflation', 'gdp', 'economy', 'economic', 'ringgit',
  'stock market', 'bursa malaysia', 'klci', 'investment', 'affordable housing',
  'urban', 'township', 'reit', 'cost of living', 'stamp duty',
  'oil price', 'crude oil', 'petrol', 'diesel', 'brent', 'opec', 'petronas',
];

// Malaysia-focused general news feeds
const FEEDS: { url: string; source: string }[] = [
  { url: 'https://www.malaysiakini.com/rss/en/news.rss', source: 'Malaysiakini' },
  { url: 'https://www.freemalaysiatoday.com/feed/', source: 'Free Malaysia Today' },
  { url: 'https://www.channelnewsasia.com/rssfeeds/8395986', source: 'Channel News Asia' },
];

// Topic-specific Google News searches, so coverage isn't limited to whatever the general feeds happen to run
const GOOGLE_NEWS_TOPICS: { query: string; source: string }[] = [
  { query: 'Malaysia economy', source: 'Google News – Malaysia Economy' },
  { query: 'Malaysia property real estate', source: 'Google News – Property' },
  { query: 'Malaysia construction industry', source: 'Google News – Construction' },
  { query: 'Malaysia oil price Petronas', source: 'Google News – Oil Prices' },
  { query: 'Bursa Malaysia stock market', source: 'Google News – Stock Market' },
];

for (const { query, source } of GOOGLE_NEWS_TOPICS) {
  FEEDS.push({
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-MY&gl=MY&ceid=MY:en`,
    source,
  });
}

export function parseFeedXml(xml: string, source: string): InsightItem[] {
  const parser = new XMLParser();
  const doc = parser.parse(xml);
  const rawItems = doc?.rss?.channel?.item;
  const items = rawItems ? (Array.isArray(rawItems) ? rawItems : [rawItems]) : [];
  return items.map((item: Record<string, unknown>, i: number) => ({
    id: `${source}-${i}`,
    title: String(item.title ?? ''),
    description: item.description ? String(item.description) : undefined,
    source,
    url: item.link ? String(item.link) : undefined,
    publishedAt: item.pubDate ? new Date(String(item.pubDate)).toISOString() : new Date().toISOString(),
  }));
}

export function filterRelevantItems<T extends { title: string; description?: string }>(items: T[], keywords: string[]): T[] {
  const lowerKeywords = keywords.map((k) => k.toLowerCase());
  return items.filter((item) => {
    const haystack = `${item.title} ${item.description ?? ''}`.toLowerCase();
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
  return relevant.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}
