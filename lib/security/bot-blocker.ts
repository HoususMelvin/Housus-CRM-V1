const ALLOWED_BOT_PATTERN =
  /googlebot|bingbot|duckduckbot|applebot|slurp|facebookexternalhit|facebot|twitterbot|linkedinbot|whatsapp|slackbot|telegrambot|discordbot/i;

const BLOCKED_SCRAPER_UA_PATTERN =
  /firecrawl|firecrawlagent|headlesschrome|phantomjs|playwright|puppeteer|selenium|webdriver|scrapy|python-requests|python-urllib|aiohttp|httpx|curl\/|wget\/|go-http-client|axios\/|node-fetch|undici|apify|diffbot|scrapingbee|oxylabs|brightdata|zyte|browserless|bytespider|ccbot|gptbot|claudebot|anthropic-ai|perplexitybot|omgili/i;

const BLOCKED_SCRAPER_HEADERS = [
  'x-firecrawl',
  'x-firecrawl-api-key',
  'x-crawler',
  'x-scraper',
];

export interface ScraperCheckResult {
  blocked: boolean;
  reason?: string;
}

/**
 * Checks incoming request headers for Firecrawl and known automated scraper signatures.
 * Allows standard browsers and legitimate search/social-preview crawlers.
 */
export function isBlockedScraperRequest(headers: Headers): ScraperCheckResult {
  for (const headerName of BLOCKED_SCRAPER_HEADERS) {
    if (headers.has(headerName)) {
      return { blocked: true, reason: `blocked-header:${headerName}` };
    }
  }

  const userAgent = headers.get('user-agent')?.trim() ?? '';
  if (!userAgent) {
    return { blocked: true, reason: 'missing-user-agent' };
  }

  if (ALLOWED_BOT_PATTERN.test(userAgent)) {
    return { blocked: false };
  }

  if (BLOCKED_SCRAPER_UA_PATTERN.test(userAgent)) {
    return { blocked: true, reason: 'blocked-user-agent' };
  }

  return { blocked: false };
}
