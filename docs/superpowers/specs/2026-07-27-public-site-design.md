# Housus — Public Site Design

Status: Approved (pending user's written-spec review)
Date: 2026-07-27

## Scope

A public-facing marketing/listings site for Housus, connecting into the **already-deployed** CRM backend (Supabase project "Housus CRM", `tjtkaujifkzdwztjdqpe`) live at `housuscrm.netlify.app`. That CRM (Admin console, Agent dashboard) already works — this spec covers only the public site, a second, separate front end reading/writing the same Supabase project.

**Out of scope:** rebuilding or modifying the existing CRM app's UI/code (its source isn't available to us — it was deployed through another path). We only add new tables/columns/policies to the shared Supabase project as needed.

## Architecture

New, standalone Next.js (App Router, TypeScript) project, deployed to Netlify as its own site. Talks to the same Supabase project via the public anon key (no service role key in this app). No auth required for visitors — this is a public marketing site, not the CRM.

```
/app
  /                      — Home
  /listings              — All Listings (resale + new developments, filterable)
  /listings/[id]         — Listing detail (gallery, description, "Request this property" form)
  /new-developments      — New Developments (featured/off-plan projects only)
  /agents                — Agents grid
  /agents/[id]           — Agent detail (bio, ratings, testimonials)
  /market-insights       — Static articles/insights
  /about                 — About Us (static)
  /contact               — General inquiry form
/lib/supabase/client.ts  — anon-key Supabase client
```

### Authentication & Database — Supabase throughout

Supabase is the single system of record for both the CRM and this public site — there is no separate auth service, session store, or database.

- **Database** — the same Postgres instance backing the deployed CRM (`tjtkaujifkzdwztjdqpe`). This site never creates its own tables outside that project; all additive migrations in this spec land there via `apply_migration`, so CRM and public site are always reading consistent data (e.g. an agent's rating shown on `/agents/[id]` is the exact same number the CRM computes).
- **Authentication** — visitors to the public site are never authenticated; every request uses the anon key, scoped entirely by RLS (public `select` on verified properties/published reviews, public `insert` on `requests`). No login, no session, no cookies tied to Supabase Auth on this site. Supabase Auth itself (the `auth.users` table, invite-accept flow) belongs to the CRM app and is untouched by this spec — we only ever add rows to `public.*` tables, never to `auth.*`.
- **Authorization boundary** — exactly like the CRM, authorization is enforced by Postgres RLS policies, not app-code checks. The public site's Supabase client has no elevated privileges; if a policy is missing or wrong, the failure mode is the request silently returning zero rows or a permission error — never a data leak past what RLS allows.

## Data Model Changes (additive migrations on existing Supabase project)

On **`properties`** (new table — none currently exists beyond the `listings_for_verification` stub, which this replaces for the admin Listings page):
- `id`, `title`, `description`, `area`, `price`, `size`, `bedrooms`, `bathrooms`
- `photos` — `text[]` of image URLs (real, licensed-free stock real estate photography)
- `listing_category` — enum `resale` | `new_development`
- `is_featured` — bool, default false (meaningful only for `new_development`; New Developments page is the only place featured listings surface)
- `listed_by_agent_id` — FK → `profiles.id`
- `is_exclusive`, `verification_status` (`pending`/`verified`/`rejected`) — carried over from the docs plan's intent, powers the existing admin Listings verification page
- RLS: public (`anon`) `select` where `verification_status = 'verified'`; agents insert their own; admin updates verification status

On **`requests`** (existing table, currently: `id`, `type`, `location`, `source`, `deadline`, `status` — no contact fields, no public insert policy):
- Add `client_name`, `client_email`, `client_phone` (text)
- Add `property_id` — nullable FK → `properties.id` (set when inquiry originates from a specific listing)
- Add RLS `insert` policy for `anon` role — required for the public site to submit leads at all

On **`profiles`** (existing table):
- Add `bio` (text), `years_active` (int)

New table **`agent_reviews`**:
- `id`, `agent_id` FK → `profiles.id`, `client_name`, `stars` (1-5), `comment`, `is_published` (bool, default false), `created_at`
- RLS: public `select` where `is_published = true`; agent/team_lead/admin see all for their scope (matches existing reviews-visibility pattern); only team_lead/admin can toggle `is_published`

## Modules

### Home (`/`)

**Purpose:** first impression, brand credibility, low-friction entry to every other section. Not a sales-heavy scroll — quiet-luxury tone per the brand guide.

**Contents:**
- Hero: full-bleed property/architecture photo, headline ("Curated Homes. Timeless Investments." per the brand guide), one-line value prop.
- Quick-inquiry strip: a compact form (name, phone/email, Buy/Rent/Sell toggle, area) that inserts directly into `requests` — the fastest possible path from visitor to lead, no page navigation required.
- Teaser rows linking out to All Listings, New Developments, Agents, and Market Insights (2-3 cards each, "View all" link) — Home never queries `properties` for a "featured" set itself; it pulls the same few most-recent verified rows All Listings would show, keeping "featured" exclusive to New Developments per your instruction.
- About/trust strip: one or two lines + a stat or two (e.g. agent count, areas covered), linking to About Us.

**Data:** reads `properties` (verified, most-recent, limit ~6), writes `requests` on submit.

### All Listings (`/listings`)

**Purpose:** the main browse/search surface — every verified listing, resale and new development together, so a visitor never has to guess which page has what they want.

**Contents:** filter bar (area, price range, bedrooms, Buy/Rent/Sell, category resale/new development), responsive grid of listing cards (photo, price, area, size, category badge), empty state when filters return nothing.

**Data:** reads `properties` where `verification_status='verified'`, client-side or query-param filtering.

### Listing Detail (`/listings/[id]`)

**Purpose:** convert interest into a lead for a specific property, and give agents' listings full presentation quality.

**Contents:** photo gallery, price/size/bedrooms/bathrooms, full description, area/location, listing agent mini-card (photo/monogram, name, rating, link to their agent page), "Request this property" form.

**Data:** reads one `properties` row by id + its `listed_by_agent_id` profile; form submit writes to `requests` with `property_id` set.

### New Developments (`/new-developments`)

**Purpose:** the off-plan/project showcase — separated from resale because new developments sell on the developer/project story (launch timeline, project renders, developer name) rather than a single unit's condition, and because this is the only page where a "featured" placement makes sense (a project launch, not one listing among hundreds).

**Contents:** featured project(s) in a large hero-style placement at the top (`is_featured=true`), followed by the rest of `listing_category='new_development'` rows in a standard grid.

**Data:** reads `properties` where `listing_category='new_development' and verification_status='verified'`, featured rows sorted first.

### Agents (`/agents`)

**Purpose:** credibility and trust — the core of your ask. A visitor should be able to size up an agent's track record before ever making contact.

**Contents:** grid of agent cards — monogram avatar, name, star rating (e.g. "★ 4.8"), coverage areas as chips, specialties (Buy/Rent/Sell), deal count, "Responds within ~X hrs" badge. Optional light sort/filter by area or specialty.

**Data:** reads `profiles` joined to `agent_details`-equivalent fields (`coverage_areas`, `specialties`, `rating`) already on the deployed `profiles` table, plus the new `bio`/`years_active` columns.

### Agent Detail (`/agents/[id]`)

**Purpose:** the deep-trust page — full write-up plus real (published) client feedback, so a visitor is confident before ever picking up the phone.

**Contents:** full bio, years active, all coverage areas/specialties, rating with a short breakdown if space allows, recent deal count, response-time badge, and a testimonials section — each published review shown as name, stars, quote. Graceful empty state if an agent has zero published reviews yet (no broken layout, a simple "New to Housus" framing instead of a blank gap).

**Data:** reads one `profiles` row by id, plus `agent_reviews` where `agent_id=:id and is_published=true`.

### Market Insights (`/market-insights`)

**Purpose:** soft authority-building content — the kind of page that makes a visitor trust the brand's expertise before they trust any one agent.

**Contents:** a small set of static articles/insight cards (title, short excerpt, read-more), e.g. area price trend commentary, buyer/seller tips. Hardcoded content array for this build — no CMS, no database table (see Open Items).

### About Us (`/about`)

**Purpose:** brand story and mission, mirrors the brand guide's "Curated. Trusted. Timeless. Personal. Elevated." pillars in prose form. Static content, reuses the same five brand-essence icons/copy from the guide.

### Contact (`/contact`)

**Purpose:** catch-all inquiry point for visitors who don't want to browse listings first (referrals, general questions, agent-agnostic buy/rent/sell interest).

**Contents:** general inquiry form (name, email, phone, message, Buy/Rent/Sell) plus static company contact info.

**Data:** writes to `requests` (no `property_id`, `source='Website form'`).

## Core Flows

**Lead capture:** Any form on the site (Home quick-inquiry strip, a listing's "Request this property", general Contact form) inserts one row into `requests` with `source = 'Website form'` and the contact fields filled in. This appears immediately in every agent's Incoming Service Requests (the deployed CRM's existing behavior — all agents see all pending requests, first-to-accept claims it; there is no auto-assignment engine in the deployed system, so we don't build one here).

**Browsing:** All Listings queries `properties` where `verification_status='verified'`, filterable by area/price/type/category. New Developments queries the same table filtered to `listing_category='new_development'`, with the featured one(s) highlighted at the top.

**Agent credibility page:** Agents grid shows name, monogram avatar (no stock headshots — see Visual Design), star rating out of 5, coverage areas, specialties, deal count. Clicking through to `/agents/[id]` shows full bio, years active, a "Responds within ~X hrs" badge (derived from existing response-time tracking), and published testimonials only (`agent_reviews` where `is_published=true`) — unpublished/internal feedback never reaches the public site.

## Visual Design

Matches the existing Housus brand guide: Midnight Navy `#1E2C52`, Warm Ivory `#F8F6F2`, Champagne Sand `#C9B28A`, Stone `#D9D7D2`. Canela Light for headings, Avenir Next for body text. Arched-doorway mark reused from the existing CRM login screen. Property photography: real, licensed-free stock real estate images (buildings/interiors). Agent avatars: monogram/initial treatment, not stock photos of real strangers — using stock headshots as fictional agents would misrepresent real people.

## Error Handling & Edge Cases

- All lead-capture forms validate required fields client-side before submit; submit button disables during the insert to prevent duplicate submissions; clear success/error confirmation shown after.
- Listings/New Developments show an empty-state message when a filter combination returns zero results.
- Agent detail page handles zero published testimonials gracefully (no empty white space / broken layout).

## Testing

No automated test framework for this static/marketing-style site (thin data-fetching layer, no complex business logic). Verification is manual: click through every page in the browser tool, submit one general inquiry and one property-specific inquiry, and confirm both rows land correctly in Supabase and are visible from the Agent dashboard's Incoming Service Requests — proving the public site actually flows into the existing CRM.

## Open Items Deferred

- Real agent-side "add listing" UI inside the CRM app itself — out of reach since we don't have that app's source; for now, listings are seeded directly into `properties` via SQL for the demo, with `verification_status` set as if already reviewed.
- Market Insights and About Us content is static (hardcoded data/copy), no CMS.
