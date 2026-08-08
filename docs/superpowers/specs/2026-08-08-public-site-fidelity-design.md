# Housus Public Site — Design Fidelity Remediation

Status: Approved
Date: 2026-08-08

## Scope

The public site (`app/(public)/`) shipped and deployed to `housus.netlify.app`, but a page-by-page audit against the original mockup (`Housus Mockups.dc.html`) found substantial gaps: missing sections, stripped-down lead forms, non-functional filter controls, and missing content that traces back to missing database columns. Colors and fonts are confirmed correct (Lora/Jost, navy/ivory/sand/stone/slate/brick tokens) — this spec is scope only, not a re-theme.

This is a single remediation pass covering every gap found, closing the whole list in one plan rather than phasing it.

**Out of scope:** mobile/responsive behavior (already handled in a prior fix wave, and the mockup is a fixed-width desktop canvas that doesn't speak to it), New Developments and Agent Detail pages (no mockup frame exists for either — no discrepancy to close), Contact page (already matches the mockup exactly).

## Data Model Changes (additive migration on `fodfcxkmsuanovbpggql`)

On **`properties`**:
- `tenure` (text, nullable) — e.g. "Freehold" / "Leasehold"
- `developer` (text, nullable)
- `completion_stage` (text, nullable) — e.g. "Pre-Launch" / "Now Selling" / "Completed"; doubles as the New-Development card/detail-page status badge text
- `maintenance_fee` (numeric, nullable)
- `unit_types` (jsonb, nullable) — array of `{type, size, price}`; small enough per project that a join table would be overkill
- `amenities` (text[], not null default `'{}'`)
- `nearest_transit` (text, nullable)
- `rental_yield` (numeric, nullable) — percentage
- `highlight` (text, nullable) — one-line summary used in the Compare table

On **`agent_details`** (existing table: `rating`, `coverage_areas`, `specialties`):
- `quote` (text, nullable) — optional short client-facing quote shown on the Agents grid card
- `blurb` (text, nullable) — short one-liner distinct from the long-form `profiles.bio` used on Agent Detail

On **`agent_reviews`**:
- `client_area` (text, nullable) — powers the Home testimonial's "— Name, Area" line

Price/sqft on the Compare page is computed client-side from `price`/`size` — no new column.

**Seed data:** a handful of existing verified listings and active agents get realistic placeholder values for every new column via `execute_sql`, so the site looks fully populated immediately; real content is entered through the CRM later.

## Shared Component Changes

**`lib/actions/leads.ts` / `validateLead`** — relaxed from "name + valid email required" to "name + (valid email OR phone) required", so the Home quick-inquiry bar (which has no email field, matching the mockup) can submit through the same action.

**`components/public/LeadForm.tsx`** — gains a second boolean prop, `showPreferences` (alongside the existing `showMessage`), adding Preferred Location (select — options: Bangsar, Mont Kiara, Bukit Bintang, TRX, KLCC, Damansara Heights, Taman Desa, per the mockup's dropdown), Budget Range (text), and Square Ft (text). Three field-sets now cover every CTA in the mockup:
- Contact page: `showMessage` only → Name/Email/Phone/Message (unchanged)
- Listings/Agents/About CTAs: `showPreferences` only → Name/Email/Phone/Location/Budget/SqFt
- Listing Detail request form: both → all 7 fields

A generic `fields: FieldName[]` prop was considered and rejected — only these 3 combinations are ever used, so boolean flags are simpler and sufficient.

**`components/public/QuickInquiryBar.tsx`** — rebuilt as its own form (not `LeadForm`, whose shape doesn't fit): Area + Buy▾ (buy/rent/sell toggle) + Name + Phone + Inquire, submitting directly via `submitLead` instead of linking out to `/contact`.

**`components/public/PropertyCard.tsx`** — badge logic: new-development → `completion_stage` text (sand fill, falls back to "NEW DEV" if null), resale → "Resale" (navy outline, previously no badge at all — closes a gap from `docs/ui/09-public-site.md` beyond what the mockup alone showed).

**`components/public/AgentCard.tsx`** — adds the optional italic `quote` line (rendered only if present) and the `blurb` line beneath the specialty/divider.

## Per-Page Changes

### Home (`/`)
- Remove "Recently Listed" (not in the mockup).
- Add "Customer Feedbacks": pulls the most recent published `agent_reviews` across all agents (quote, stars, client name + `client_area`, verified-client badge), positioned between New Developments and Market Insights.
- New `QuickInquiryBar` (see above).
- "● Live feed" badge added next to the Market Insights teaser heading (pulsing dot, matches the standalone Insights page).

### All Listings (`/listings`)
- Filter bar: Buy▾, Category▾, Price▾, and Beds/Baths▾ become real functional filters, wired to the existing `parseListingFilters`/query-builder support from the original plan (previously built but unused by 3 of these 4 controls). The mockup's "More Filters" pill is **dropped** — every filter the schema supports is already covered by the other four controls, so a pill with nothing behind it would just repeat the non-functional pattern this remediation is fixing.
- "Can't find it?" CTA form: `showPreferences`.

### Listing Detail (`/listings/[id]`)
- Photo gallery: primary photo + thumbnail strip from the existing `photos[]` array.
- Status badge (same logic as `PropertyCard`).
- Field grid gains Tenure, Developer, Completion Stage, Maintenance Fee.
- Unit Types table (renders `unit_types` jsonb as type/size/price rows) — new-development listings only.
- Amenities list (renders `amenities[]` as tags).
- Request form: `showMessage` + `showPreferences` (all 7 fields).
- "Recommended Agents" (plural): the listed agent plus one more agent sharing a coverage area, if one exists. The mockup's job-title-style subtext ("Co-Founder · Responds ~1hr") is simplified to name + "Responds ~Xhr" only — there's no job-title field in the schema, and inventing one is out of scope.
- Embedded "Compare Similar Properties": up to 3 other verified/available listings in the same area, each with a checkbox that toggles the same `housus-compare` localStorage key `CompareToggle` already uses, with a "Compare Selected (N) →" button once 2+ are checked.

### New Developments (`/new-developments`)
No mockup frame exists beyond its Home-page teaser and individual Listing Detail pages — no changes planned; benefits indirectly from the `PropertyCard`/status-badge changes above.

### Agents (`/agents`)
- `AgentCard` quote/blurb (see above).
- "Ready to work with one of us?" CTA form: `showPreferences`.

### Agent Detail (`/agents/[id]`)
No public-site mockup frame exists — no changes planned.

### Market Insights (`/market-insights`)
Replaces the fully static article array with a live merge of 3 confirmed-working RSS feeds — **Malaysiakini** (`https://www.malaysiakini.com/rss/en/news.rss`), **Free Malaysia Today** (`https://www.freemalaysiatoday.com/feed/`), and **Channel News Asia** (`https://www.channelnewsasia.com/rssfeeds/8395986`). The other 4 sources originally requested — The Edge Malaysia, i3investor, NAPIC, Bloomberg — do not expose a public RSS feed (confirmed by direct request: paywalled, forum-style/no feed, government data portal with no feed, and Bloomberg's public RSS is largely discontinued) and are excluded rather than scraped.

- Server-side fetch + parse (new dependency: `fast-xml-parser`, no other RSS library needed) on each page load, cached via Next.js `revalidate` (~30 min).
- Each feed's items are keyword-filtered before merging, case-insensitive match against title or description containing any of: `property`, `real estate`, `housing`, `home price`, `mortgage`, `OPR`, `overnight policy rate`, `Bank Negara`, `interest rate`, `rental`, `condo`, `apartment`, `landed`, `developer`, `launch` (real estate development). This exact list lives in one exported constant so it's easy to tune after seeing real feed output.
- A single hardcoded "Housus Journal" entry stays mixed in as the one editorial/"Featured"-tagged item, same as the mockup's example set.
- If a feed fails to fetch, it's skipped silently rather than breaking the page.
- "● Live feed" badge next to the title (now literally accurate).
- "Show: Last 24 hrs / Last 48 hrs / Last 7 days / All time" pills filter the merged, real-timestamped list client-side.
- Item count: Home's teaser shows the top 4 merged items; the standalone Market Insights page shows the top 15 — matching the mockup's placeholder counts for each context.

### About (`/about`)
- Hero photo (behind the title, navy gradient overlay) — stock photo URL, same pattern as Home's hero.
- Story photo next to the intro paragraph (two-column layout).
- "The Housus Journey" — 5-stage animated SVG timeline (Consultation → MM2H Advisory → Renovation → Property Management → Rental/Sale). The original plan explicitly deferred this as decorative/non-essential; it's included here because this remediation closes the full gap list, but it is the single most animation-heavy piece of the whole plan relative to its content value.
- "Start your journey" CTA form: `showPreferences`.

### Contact (`/contact`)
No changes — already matches the mockup exactly.

### Compare (`/compare`)
- Expand from 5 to 11 rows: Price, Location, Built-up, Price/sqft (computed), Layout, Tenure, Maintenance, Nearest Transit, Rental Yield, Status (`completion_stage`), Highlight.
- Photo + status badge per column.
- View listing / Remove actions per column.

## Error Handling & Edge Cases

- RSS feed fetch failures are caught per-feed and skipped, never surfaced as a page error.
- Listing Detail's "Recommended Agents" and "Compare Similar Properties" both degrade gracefully to fewer/zero items rather than breaking layout when no matches exist.
- Unit Types table and Amenities list only render when their respective columns are non-empty.
- `validateLead`'s relaxed rule (name + email-or-phone) still rejects a submission with neither.

## Testing

Same constraint as the original plan: Vitest for anything with a branch or parsing step, manual browser verification for page-level UI. New testable units: the RSS keyword-filter function (mock parsed feed items in, filtered items out), the Compare page's price/sqft computation, and `validateLead`'s relaxed name+(email-or-phone) rule. Presentational-only additions (photo gallery, unit-types table, Journey timeline, testimonial cards) are manual-verification only.

## Open Items Deferred

- No CMS for the Housus Journal editorial entry — stays hardcoded.
- No image upload/management — new photo fields (About hero/story, any new listing photos) use the same external stock-photo-URL pattern already in use, not a real upload pipeline.
- No pagination for the RSS-merged Market Insights list — capped at a fixed count of most recent relevant items across the 3 feeds.
- New components (gallery, unit-types table, Journey timeline, testimonial cards, Compare-similar grid) must follow the same responsive patterns established in the previous fix wave — not re-specified here, just applied consistently during implementation.
