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
