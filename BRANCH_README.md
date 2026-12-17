# aariz/security-fixes

- Added Firecrawl/scraper blocking (`lib/security/bot-blocker.ts`, `middleware.ts`, `app/robots.ts`) and per-IP rate limiting on `/api/agents` and `/api/search`.
- Added browser-level screenshot/print deterrents (`ContentProtection.tsx`, `app/globals.css`, `next.config.js`) and per-viewer diagonal watermarking (`ViewerWatermark.tsx`) on `/dashboard` and `/admin`.
