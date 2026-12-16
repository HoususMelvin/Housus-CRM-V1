import fs from "node:fs";
import path from "node:path";
import type { MetadataRoute } from "next";
import { getPublicProperties } from "@/lib/public-data";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://housus.co").replace(/\/+$/, "");
const PUBLIC_APP_DIR = fs.existsSync(path.join(process.cwd(), "src/app/(public)"))
  ? path.join(process.cwd(), "src/app/(public)")
  : path.join(process.cwd(), "app/(public)");

// Scans ONLY app/(public) so internal CRM routes (/dashboard, /admin, /auth, /track)
// never leak into sitemap.xml.
function findPublicPages(dir: string, route = ""): string[] {
  const routes: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name === "page.tsx") routes.push(route);
    if (!entry.isDirectory() || entry.name.startsWith("[") || entry.name.startsWith("_")) continue;
    const segment = entry.name.startsWith("(") ? "" : `/${entry.name}`;
    routes.push(...findPublicPages(path.join(dir, entry.name), route + segment));
  }
  return routes;
}

// Routes marked noindex until full editorial content is published.
const EXCLUDED_ROUTES = new Set(["/market-insights"]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const properties = await getPublicProperties();
  return [
    ...findPublicPages(PUBLIC_APP_DIR)
      .filter((route) => !EXCLUDED_ROUTES.has(route))
      .map((route) => ({
      url: `${SITE}${route}`,
      lastModified: now,
      changeFrequency: (route === "" || route === "/properties" || route === "/new-launches"
        ? "weekly"
        : "monthly") as "weekly" | "monthly",
      priority: route === "" ? 1.0 : route === "/properties" || route === "/new-launches" ? 0.9 : 0.7,
    })),
    ...properties.map((p) => ({
      url: `${SITE}/properties/${p.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
