import { describe, it, expect } from 'vitest';
import { parseFeedXml, filterRelevantItems, INSIGHT_KEYWORDS } from '../../lib/market-insights';

const SAMPLE_RSS = `<?xml version="1.0"?>
<rss version="2.0"><channel>
  <item><title>Housing prices rise in Klang Valley</title><link>https://example.com/1</link><pubDate>Mon, 04 Aug 2026 10:00:00 GMT</pubDate></item>
  <item><title>National football team wins friendly</title><link>https://example.com/2</link><pubDate>Mon, 04 Aug 2026 09:00:00 GMT</pubDate></item>
</channel></rss>`;

describe('parseFeedXml', () => {
  it('extracts title/link/publishedAt per item, tagged with source', () => {
    const items = parseFeedXml(SAMPLE_RSS, 'Test Source');
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ title: 'Housing prices rise in Klang Valley', source: 'Test Source', url: 'https://example.com/1' });
    expect(new Date(items[0].publishedAt).toISOString()).toBe(new Date('Mon, 04 Aug 2026 10:00:00 GMT').toISOString());
  });
  it('returns an empty array for a feed with no items', () => {
    const items = parseFeedXml('<?xml version="1.0"?><rss version="2.0"><channel></channel></rss>', 'Empty');
    expect(items).toEqual([]);
  });
});

describe('filterRelevantItems', () => {
  it('keeps items whose title matches a keyword', () => {
    const items = [{ title: 'Housing prices rise in Klang Valley' }, { title: 'National football team wins friendly' }];
    expect(filterRelevantItems(items, INSIGHT_KEYWORDS)).toEqual([items[0]]);
  });
  it('is case-insensitive', () => {
    const items = [{ title: 'BANK NEGARA holds OPR steady' }];
    expect(filterRelevantItems(items, INSIGHT_KEYWORDS)).toEqual(items);
  });
});
