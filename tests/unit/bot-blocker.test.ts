import { describe, expect, it } from 'vitest';
import { isBlockedScraperRequest } from '@/lib/security/bot-blocker';

function headersWith(entries: Record<string, string>): Headers {
  return new Headers(entries);
}

describe('isBlockedScraperRequest', () => {
  it('blocks Firecrawl and known scraper user agents', () => {
    const blockedAgents = [
      'FirecrawlAgent/1.0',
      'Mozilla/5.0 (compatible; firecrawl/2.0)',
      'Mozilla/5.0 HeadlessChrome/122.0.0.0 Safari/537.36',
      'Playwright/1.42.0',
      'Puppeteer/22.0.0',
      'python-requests/2.31.0',
      'curl/8.4.0',
      'ApifyBot/1.0',
      'Diffbot',
      'CCBot/2.0',
    ];

    for (const ua of blockedAgents) {
      const result = isBlockedScraperRequest(headersWith({ 'user-agent': ua }));
      expect(result.blocked, `Expected ${ua} to be blocked`).toBe(true);
    }
  });

  it('blocks requests with scraper headers or missing user-agent', () => {
    expect(isBlockedScraperRequest(headersWith({})).blocked).toBe(true);
    expect(
      isBlockedScraperRequest(
        headersWith({
          'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
          'x-firecrawl': '1',
        })
      ).blocked
    ).toBe(true);
  });

  it('allows standard browsers and legitimate search/social bots', () => {
    const allowedAgents = [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      'WhatsApp/2.23.20.0 A',
    ];

    for (const ua of allowedAgents) {
      const result = isBlockedScraperRequest(headersWith({ 'user-agent': ua }));
      expect(result.blocked, `Expected ${ua} to be allowed`).toBe(false);
    }
  });
});
