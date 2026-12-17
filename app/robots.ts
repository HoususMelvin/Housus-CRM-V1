import type { MetadataRoute } from "next";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://housus.co").replace(/\/+$/, "");

const BLOCKED_AI_AND_SCRAPER_AGENTS = [
  "FirecrawlAgent",
  "CCBot",
  "Bytespider",
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "Diffbot",
  "Omgilibot",
];

// Google may only crawl the site when ALLOW_SEARCH_INDEXING=true is set at build time.
// Set it ONLY on the live production Netlify site. Preview/staging/local builds block all crawlers.
export default function robots(): MetadataRoute.Robots {
  if (process.env.ALLOW_SEARCH_INDEXING !== "true") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: [
      {
        userAgent: BLOCKED_AI_AND_SCRAPER_AGENTS,
        disallow: "/",
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/dashboard/", "/admin/", "/auth/", "/track/"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
