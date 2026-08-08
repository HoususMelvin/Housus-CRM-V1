# Public Site Design-Fidelity Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the gap between the shipped public site (`housus.netlify.app`) and the original mockup (`Housus Mockups.dc.html`), per `docs/superpowers/specs/2026-08-08-public-site-fidelity-design.md` — missing sections, stripped-down lead forms, non-functional filters, and content that traces back to missing database columns.

**Architecture:** Same app, same route group (`app/(public)/`), same Supabase project (`fodfcxkmsuanovbpggql`). One additive migration extends `properties`, `agent_details`, `agent_reviews`. Shared components (`LeadForm`, `PropertyCard`, `AgentCard`) grow new optional capabilities rather than forking. Market Insights moves from a fully static array to a live RSS merge (new dependency: `fast-xml-parser`).

**Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, `@supabase/supabase-js`, Vitest, `fast-xml-parser` (new).

## Global Constraints

- Colors/fonts are already correct (Lora/Jost, navy/ivory/sand/stone/slate/brick/cream Tailwind tokens) — do not touch `tailwind.config.ts`.
- No `auth.signUp`/`auth.signInWithPassword` anywhere in `app/(public)/`.
- All public Supabase reads use the anon/publishable key only, never service-role.
- Manual browser verification is the primary test method; Vitest is required only for anything with a branch or a parsing step (per `docs/superpowers/specs/2026-07-27-public-site-design.md`, still binding).
- No new UI component library — Tailwind only.
- New responsive components (gallery, timeline, tables, testimonial cards) follow the same breakpoint patterns already in the codebase (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`, `flex-col md:flex-row`, `static ... md:absolute`) — do not invent new patterns.
- RSS feed fetch failures are caught per-feed and skipped silently — a down feed never breaks the page.
- `validateLead` requires name + (valid email OR non-empty phone) — relaxed from "name + valid email" so the Home quick-inquiry bar (no email field, matching the mockup) can submit.

---

## File Structure

```
supabase/migrations/
  0024_public_site_fidelity.sql       — new columns on properties/agent_details/agent_reviews

lib/
  listings.ts                          — MODIFY: extend PublicProperty/PROPERTY_FIELDS, add getListingBadge, UnitType
  leads-validation.ts                  — MODIFY: relax validateLead
  format.ts                            — MODIFY: add formatPricePerSqft, formatRelativeTime
  market-insights.ts                   — NEW: replaces market-insights-data.ts — RSS fetch/parse/filter/merge
  market-insights-data.ts              — DELETE (folded into market-insights.ts)
  compare-storage.ts                   — NEW: shared localStorage compare-selection helpers

components/public/
  LeadForm.tsx                         — MODIFY: add showPreferences prop
  QuickInquiryBar.tsx                  — MODIFY: rebuild as Buy▾/Area/Name/Phone/Inquire
  PropertyCard.tsx                     — MODIFY: use getListingBadge
  AgentCard.tsx                        — MODIFY: add quote/blurb
  CompareToggle.tsx                    — MODIFY: use lib/compare-storage.ts
  ListingsFilterBar.tsx                — MODIFY: functional Buy/Category/Price/Beds-Baths, drop More Filters
  InsightsFeed.tsx                     — NEW: client, time-filter pills + article list
  PhotoGallery.tsx                     — NEW: client, primary + thumbnail strip
  CompareSimilar.tsx                   — NEW: client, embedded similar-properties mini-grid
  CompareTable.tsx                     — NEW: client, Compare page's table + View/Remove actions
  JourneyTimeline.tsx                  — NEW: server, animated 5-stage SVG timeline

app/(public)/
  page.tsx                             — MODIFY: Home — remove Recently Listed, add Customer Feedbacks, live-feed badge
  listings/page.tsx                    — MODIFY: functional filter bar, CTA showPreferences
  listings/[id]/page.tsx               — MODIFY: gallery, badge, extended fields, unit types, amenities, recommended agents, compare-similar
  agents/page.tsx                      — MODIFY: quote/blurb query fields, CTA showPreferences
  market-insights/page.tsx             — MODIFY: RSS-driven via InsightsFeed
  about/page.tsx                       — MODIFY: hero/story photos, JourneyTimeline, CTA showPreferences
  compare/page.tsx                     — MODIFY: 11 rows via CompareTable

tests/unit/
  format.test.ts                       — MODIFY: add formatPricePerSqft, formatRelativeTime cases
  leads-validation.test.ts             — MODIFY: add phone-only and both-missing cases
  listing-badge.test.ts                — NEW: getListingBadge
  market-insights.test.ts              — NEW: filterRelevantItems, parseFeedXml
```

**Interfaces produced by this plan:**
- `lib/listings.ts` adds `export type UnitType = { type: string; size: number; price: number }`, extends `PublicProperty` with `tenure`, `developer`, `completion_stage`, `maintenance_fee`, `unit_types: UnitType[] | null`, `amenities: string[]`, `nearest_transit`, `rental_yield`, `highlight` (all nullable except `amenities`), and adds `getListingBadge(property: Pick<PublicProperty, 'listing_category' | 'completion_stage'>): { text: string; variant: 'sand' | 'outline' }`.
- `lib/format.ts` adds `formatPricePerSqft(price: number | null, size: number | null): string` and `formatRelativeTime(iso: string): string`.
- `lib/market-insights.ts` exports `type InsightItem = { id: string; title: string; source: string; url?: string; publishedAt: string; featured?: boolean }`, `INSIGHT_KEYWORDS: string[]`, `parseFeedXml(xml: string, source: string): InsightItem[]`, `filterRelevantItems<T extends { title: string }>(items: T[], keywords: string[]): T[]`, `fetchInsights(): Promise<InsightItem[]>`.
- `lib/compare-storage.ts` exports `readCompareSelection(): string[]`, `toggleCompareSelection(id: string): string[]`, `removeFromCompareSelection(id: string): string[]`.
- `components/public/LeadForm.tsx` gains `showPreferences?: boolean` prop (default `false`).

---

### Task 1: Schema migration + seed placeholder data

**Files:**
- Create: `supabase/migrations/0024_public_site_fidelity.sql`

**Interfaces:**
- Produces: new columns consumed by every later task (`lib/listings.ts`'s `PublicProperty` in Task 2 maps 1:1 to these).

- [ ] **Step 1: Write the migration**

```sql
-- supabase/migrations/0024_public_site_fidelity.sql

alter table properties
  add column tenure text,
  add column developer text,
  add column completion_stage text,
  add column maintenance_fee numeric,
  add column unit_types jsonb,
  add column amenities text[] not null default '{}',
  add column nearest_transit text,
  add column rental_yield numeric,
  add column highlight text;

grant select (tenure, developer, completion_stage, maintenance_fee, unit_types,
              amenities, nearest_transit, rental_yield, highlight) on properties to anon;

alter table agent_details
  add column quote text,
  add column blurb text;

alter table agent_reviews
  add column client_area text;
```

Note: `agent_details` and `agent_reviews` have no column-level anon restriction (unlike `properties`/`profiles` — see `0021_restrict_public_columns.sql`), so no additional `grant` is needed for their new columns.

- [ ] **Step 2: Apply the migration**

Apply via `apply_migration` (ToolSearch `select:mcp__6a9609f1-9c37-4d17-8467-dab53bbcde38__apply_migration,mcp__6a9609f1-9c37-4d17-8467-dab53bbcde38__get_advisors,mcp__6a9609f1-9c37-4d17-8467-dab53bbcde38__execute_sql` first) to project `fodfcxkmsuanovbpggql`.

- [ ] **Step 3: Verify with advisors**

Run `get_advisors` (`type: security`) — confirm the finding set is unchanged from before this migration (only the pre-existing SECURITY DEFINER/leaked-password-protection WARNs).

- [ ] **Step 4: Seed placeholder data on new-development listings**

Run via `execute_sql`:

```sql
update properties
set
  tenure = 'Leasehold (99 years)',
  developer = 'Sunrise Development Sdn Bhd',
  maintenance_fee = 0.35,
  unit_types = '[{"type":"Type A","size":850,"price":780000},{"type":"Type B","size":1100,"price":980000},{"type":"Type C","size":1450,"price":1250000}]'::jsonb,
  amenities = array['Infinity Pool','24-hr Security','Gymnasium','Sky Lounge','Covered Parking'],
  nearest_transit = 'MRT — 650m',
  rental_yield = 4.2,
  highlight = 'Leasehold tower with panoramic KLCC skyline views'
where listing_category = 'new_development' and verification_status = 'verified';

with ranked_new_dev as (
  select id, row_number() over (order by created_at) as rn
  from properties
  where listing_category = 'new_development' and verification_status = 'verified'
)
update properties p
set completion_stage = case ranked_new_dev.rn % 3
  when 1 then 'Pre-Launch'
  when 2 then 'Now Selling'
  else 'Completed'
end
from ranked_new_dev
where p.id = ranked_new_dev.id;
```

- [ ] **Step 5: Seed placeholder data on resale listings**

Run via `execute_sql`:

```sql
update properties
set
  tenure = 'Freehold',
  maintenance_fee = 0.28,
  amenities = array['Covered Parking','24-hr Security','Playground'],
  nearest_transit = 'LRT — 900m',
  rental_yield = 3.6,
  highlight = 'Renovated corner unit with a dual-key layout'
where listing_category = 'resale' and verification_status = 'verified';
```

- [ ] **Step 6: Seed agent quote/blurb**

Run via `execute_sql`:

```sql
with ranked_agents as (
  select ad.profile_id, row_number() over (order by ad.profile_id) as rn
  from agent_details ad
  join profiles p on p.id = ad.profile_id
  where p.role = 'agent' and p.status = 'active'
)
update agent_details ad
set
  quote = case ranked_agents.rn % 3
    when 1 then 'Housus made our first home purchase feel effortless.'
    when 2 then 'Attentive, transparent, and genuinely invested in finding the right fit.'
    else null
  end,
  blurb = case ranked_agents.rn % 3
    when 1 then 'Specialist in Mont Kiara and KLCC high-rises, with deep Klang Valley market knowledge.'
    when 2 then 'Focused on Bangsar and Damansara Heights landed homes for growing families.'
    else 'Helps first-time buyers navigate financing, viewings, and negotiation end-to-end.'
  end
from ranked_agents
where ad.profile_id = ranked_agents.profile_id;
```

- [ ] **Step 7: Seed Home-page testimonials**

Run via `execute_sql`:

```sql
with agents as (
  select id, row_number() over (order by created_at) as rn
  from profiles
  where role = 'agent' and status = 'active'
  limit 3
),
reviews as (
  select * from (values
    (1, 'Mei Ling Tan', 'Mont Kiara', 5, 'Housus made our first home purchase feel effortless from start to finish.'),
    (2, 'Arif Rahman', 'Bangsar', 5, 'Attentive, transparent, and genuinely invested in finding the right fit for our family.'),
    (3, 'Sarah Lim', 'KLCC', 4, 'Great local knowledge and always responsive — highly recommend.')
  ) as t(rn, client_name, client_area, stars, comment)
)
insert into agent_reviews (agent_id, client_name, client_area, stars, comment, is_published)
select agents.id, reviews.client_name, reviews.client_area, reviews.stars, reviews.comment, true
from agents join reviews on agents.rn = reviews.rn;
```

If this inserts 0 rows (no active agents exist yet), Home's Customer Feedbacks section will render its empty state — that's an existing, already-handled condition, not a bug in this step.

- [ ] **Step 8: Commit**

```bash
git add supabase/migrations/0024_public_site_fidelity.sql
git commit -m "feat: extend schema for design-fidelity remediation (properties/agent_details/agent_reviews)"
```

---

### Task 2: `lib/listings.ts` — extended type, fields, badge helper

**Files:**
- Modify: `lib/listings.ts`
- Test: `tests/unit/listing-badge.test.ts`

**Interfaces:**
- Consumes: Task 1's new columns.
- Produces: `UnitType`, extended `PublicProperty`, extended `PROPERTY_FIELDS`, `getListingBadge()` — used by Tasks 6, 8, 9.

- [ ] **Step 1: Write the failing test**

```typescript
// tests/unit/listing-badge.test.ts
import { describe, it, expect } from 'vitest';
import { getListingBadge } from '../../lib/listings';

describe('getListingBadge', () => {
  it('badges a new development with its completion stage, sand variant', () => {
    expect(getListingBadge({ listing_category: 'new_development', completion_stage: 'Pre-Launch' }))
      .toEqual({ text: 'PRE-LAUNCH', variant: 'sand' });
  });
  it('falls back to NEW DEV when completion_stage is null', () => {
    expect(getListingBadge({ listing_category: 'new_development', completion_stage: null }))
      .toEqual({ text: 'NEW DEV', variant: 'sand' });
  });
  it('badges a resale listing as Resale, outline variant', () => {
    expect(getListingBadge({ listing_category: 'resale', completion_stage: null }))
      .toEqual({ text: 'RESALE', variant: 'outline' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/listing-badge.test.ts`
Expected: FAIL — `getListingBadge` is not exported.

- [ ] **Step 3: Extend `lib/listings.ts`**

Replace the file's contents with:

```typescript
export type ListingCategory = 'resale' | 'new_development';

export type UnitType = { type: string; size: number; price: number };

// Explicit column list matching the anon column grant in
// supabase/migrations/0021_restrict_public_columns.sql and 0024_public_site_fidelity.sql.
// Keep in sync with those grants.
export const PROPERTY_FIELDS =
  'id, title, description, area, price, price_max, size, bedrooms, bathrooms, photos, listing_category, is_featured, listed_by_agent_id, created_at, verification_status, status, tenure, developer, completion_stage, maintenance_fee, unit_types, amenities, nearest_transit, rental_yield, highlight' as const;

export type PublicProperty = {
  id: string;
  title: string;
  description: string | null;
  area: string;
  price: number | null;
  price_max: number | null;
  size: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  photos: string[];
  listing_category: ListingCategory;
  is_featured: boolean;
  listed_by_agent_id: string | null;
  status: 'available' | 'reserved' | 'sold';
  tenure: string | null;
  developer: string | null;
  completion_stage: string | null;
  maintenance_fee: number | null;
  unit_types: UnitType[] | null;
  amenities: string[];
  nearest_transit: string | null;
  rental_yield: number | null;
  highlight: string | null;
};

export type ListingFilters = {
  area?: string;
  category?: ListingCategory;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
};

const CATEGORIES: ListingCategory[] = ['resale', 'new_development'];

export function parseListingFilters(searchParams: URLSearchParams): ListingFilters {
  const filters: ListingFilters = {};
  const area = searchParams.get('area');
  if (area) filters.area = area;

  const category = searchParams.get('category');
  if (category && (CATEGORIES as string[]).includes(category)) {
    filters.category = category as ListingCategory;
  }

  const minPrice = searchParams.get('minPrice');
  if (minPrice && !Number.isNaN(Number(minPrice))) filters.minPrice = Number(minPrice);

  const maxPrice = searchParams.get('maxPrice');
  if (maxPrice && !Number.isNaN(Number(maxPrice))) filters.maxPrice = Number(maxPrice);

  const minBeds = searchParams.get('minBeds');
  if (minBeds && !Number.isNaN(Number(minBeds))) filters.minBeds = Number(minBeds);

  return filters;
}

export function getListingBadge(
  property: Pick<PublicProperty, 'listing_category' | 'completion_stage'>
): { text: string; variant: 'sand' | 'outline' } {
  if (property.listing_category === 'new_development') {
    return { text: (property.completion_stage ?? 'NEW DEV').toUpperCase(), variant: 'sand' };
  }
  return { text: 'RESALE', variant: 'outline' };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/unit/listing-badge.test.ts`
Expected: PASS

- [ ] **Step 5: Run the full suite to confirm nothing else broke**

Run: `npm test`
Expected: PASS (the `PublicProperty` type change is additive, no existing consumer breaks)

- [ ] **Step 6: Commit**

```bash
git add lib/listings.ts tests/unit/listing-badge.test.ts
git commit -m "feat: extend PublicProperty with fidelity fields, add getListingBadge"
```

---

### Task 3: Relaxed lead validation + `LeadForm` preferences fields

**Files:**
- Modify: `lib/leads-validation.ts`, `components/public/LeadForm.tsx`
- Test: `tests/unit/leads-validation.test.ts`

**Interfaces:**
- Produces: `validateLead` accepting phone-only leads; `LeadForm`'s `showPreferences` prop — consumed by Tasks 5, 7, 8, 10.

- [ ] **Step 1: Write the failing tests**

Replace `tests/unit/leads-validation.test.ts` with:

```typescript
import { describe, it, expect } from 'vitest';
import { validateLead } from '../../lib/leads-validation';

describe('validateLead', () => {
  it('requires a name', () => {
    expect(validateLead({ name: '', email: '', phone: '' }).ok).toBe(false);
  });
  it('rejects a malformed email even when non-empty', () => {
    expect(validateLead({ name: 'Jane', email: 'not-an-email', phone: '' }).ok).toBe(false);
  });
  it('accepts a valid email with no phone', () => {
    expect(validateLead({ name: 'Jane', email: 'jane@example.com', phone: '' }).ok).toBe(true);
  });
  it('accepts a phone with no email', () => {
    expect(validateLead({ name: 'Jane', email: '', phone: '017-6269399' }).ok).toBe(true);
  });
  it('rejects when both email and phone are empty', () => {
    expect(validateLead({ name: 'Jane', email: '', phone: '' }).ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify the new cases fail**

Run: `npm test -- tests/unit/leads-validation.test.ts`
Expected: FAIL on the phone-only case (current code hard-requires a valid email).

- [ ] **Step 3: Relax `lib/leads-validation.ts`**

```typescript
export type LeadInput = { name: string; email: string; phone: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLead(input: LeadInput): { ok: true } | { ok: false; error: string } {
  if (!input.name.trim()) return { ok: false, error: 'Name is required.' };
  const email = input.email.trim();
  const phone = input.phone.trim();
  if (!email && !phone) return { ok: false, error: 'An email or phone number is required.' };
  if (email && !EMAIL_RE.test(email)) return { ok: false, error: 'A valid email is required.' };
  return { ok: true };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/unit/leads-validation.test.ts`
Expected: PASS

- [ ] **Step 5: Add `showPreferences` to `LeadForm`**

Replace `components/public/LeadForm.tsx` with:

```tsx
'use client';
import { useState } from 'react';
import { submitLead } from '@/lib/actions/leads';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const LOCATIONS = ['Bangsar', 'Mont Kiara', 'Bukit Bintang', 'TRX', 'KLCC', 'Damansara Heights', 'Taman Desa'];

export function LeadForm({
  propertyId = '',
  submitLabel = 'Send inquiry →',
  showMessage = true,
  showPreferences = false,
}: {
  propertyId?: string;
  submitLabel?: string;
  showMessage?: boolean;
  showPreferences?: boolean;
}) {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function handleSubmit(formData: FormData) {
    setStatus('submitting');
    const result = await submitLead(formData);
    if (result.ok) {
      setStatus('done');
    } else {
      setError(result.error);
      setStatus('error');
    }
  }

  if (status === 'done') {
    return (
      <div className="rounded-md border border-stone p-6 text-center">
        <div className="font-serif text-xl text-navy">Thanks — we&apos;ll be in touch</div>
        <p className="mt-2 text-sm text-navy/70">An agent will reach out within 2 hours.</p>
      </div>
    );
  }

  return (
    <form action={handleSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="propertyId" value={propertyId} />
      <Input name="name" placeholder="Name" required />
      <Input name="email" type="email" placeholder="Email" />
      <Input name="phone" placeholder="Phone" />
      {showPreferences && (
        <>
          <select name="preferredLocation" defaultValue="" className="rounded-md border border-stone bg-ivory px-3.5 py-2.5 text-sm text-navy">
            <option value="">Preferred Location ▾</option>
            {LOCATIONS.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
          </select>
          <Input name="budgetRange" placeholder="Budget Range" />
          <Input name="squareFt" placeholder="Square Ft" />
        </>
      )}
      {showMessage && (
        <textarea name="message" placeholder="Message" className="rounded-md border border-stone bg-ivory px-3.5 py-2.5 text-sm text-navy placeholder:text-slate" />
      )}
      {error && <p className="text-sm text-brick">{error}</p>}
      <Button type="submit" disabled={status === 'submitting'}>{submitLabel}</Button>
    </form>
  );
}
```

Note: `email` is no longer `required` at the HTML level (phone-only submissions are now valid) — `validateLead` is the real gate, matching the relaxed rule from Step 3. `preferredLocation`/`budgetRange`/`squareFt` are accepted by the form but not yet persisted (`requests` has no columns for them) — same documented scope gap as the existing `message` field in `lib/actions/leads.ts`, not a defect.

- [ ] **Step 6: Manual verification**

Run dev server, visit `/contact` — confirm the form still renders 4 fields (Name/Email/Phone/Message) unchanged, and that submitting with only a phone (no email) now succeeds.

- [ ] **Step 7: Commit**

```bash
git add lib/leads-validation.ts components/public/LeadForm.tsx tests/unit/leads-validation.test.ts
git commit -m "feat: relax lead validation to email-or-phone, add LeadForm preferences fields"
```

---

### Task 4: Market Insights — live RSS feed

**Files:**
- Create: `lib/market-insights.ts`, `components/public/InsightsFeed.tsx`, `tests/unit/market-insights.test.ts`
- Delete: `lib/market-insights-data.ts`
- Modify: `app/(public)/market-insights/page.tsx`, `lib/format.ts`, `tests/unit/format.test.ts`

**Interfaces:**
- Produces: `InsightItem`, `INSIGHT_KEYWORDS`, `parseFeedXml`, `filterRelevantItems`, `fetchInsights` — consumed by this task's page and by Task 5 (Home teaser). `formatRelativeTime` — consumed by `InsightsFeed`.

- [ ] **Step 1: Install the RSS parser dependency**

```bash
npm install fast-xml-parser
```

- [ ] **Step 2: Write the failing tests**

```typescript
// tests/unit/market-insights.test.ts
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
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test -- tests/unit/market-insights.test.ts`
Expected: FAIL — `lib/market-insights.ts` doesn't exist yet.

- [ ] **Step 4: Implement `lib/market-insights.ts`**

```typescript
import { XMLParser } from 'fast-xml-parser';

export type InsightItem = {
  id: string;
  title: string;
  source: string;
  url?: string;
  publishedAt: string;
  featured?: boolean;
};

export const INSIGHT_KEYWORDS = [
  'property', 'real estate', 'housing', 'home price', 'mortgage', 'opr',
  'overnight policy rate', 'bank negara', 'interest rate', 'rental',
  'condo', 'apartment', 'landed', 'developer', 'launch',
];

const FEEDS: { url: string; source: string }[] = [
  { url: 'https://www.malaysiakini.com/rss/en/news.rss', source: 'Malaysiakini' },
  { url: 'https://www.freemalaysiatoday.com/feed/', source: 'Free Malaysia Today' },
  { url: 'https://www.channelnewsasia.com/rssfeeds/8395986', source: 'Channel News Asia' },
];

const HOUSUS_JOURNAL_ENTRY: InsightItem = {
  id: 'housus-journal-1',
  title: 'What First-Time Buyers Ask Us Most',
  source: 'Housus Journal',
  publishedAt: new Date().toISOString(),
  featured: true,
};

export function parseFeedXml(xml: string, source: string): InsightItem[] {
  const parser = new XMLParser();
  const doc = parser.parse(xml);
  const rawItems = doc?.rss?.channel?.item;
  const items = rawItems ? (Array.isArray(rawItems) ? rawItems : [rawItems]) : [];
  return items.map((item: Record<string, unknown>, i: number) => ({
    id: `${source}-${i}`,
    title: String(item.title ?? ''),
    source,
    url: item.link ? String(item.link) : undefined,
    publishedAt: item.pubDate ? new Date(String(item.pubDate)).toISOString() : new Date().toISOString(),
  }));
}

export function filterRelevantItems<T extends { title: string }>(items: T[], keywords: string[]): T[] {
  const lowerKeywords = keywords.map((k) => k.toLowerCase());
  return items.filter((item) => {
    const haystack = item.title.toLowerCase();
    return lowerKeywords.some((k) => haystack.includes(k));
  });
}

export async function fetchInsights(): Promise<InsightItem[]> {
  const results = await Promise.allSettled(
    FEEDS.map(async ({ url, source }) => {
      const res = await fetch(url, { next: { revalidate: 1800 } });
      if (!res.ok) throw new Error(`Feed ${source} returned ${res.status}`);
      const xml = await res.text();
      return parseFeedXml(xml, source);
    })
  );

  const items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  const relevant = filterRelevantItems(items, INSIGHT_KEYWORDS);
  return [HOUSUS_JOURNAL_ENTRY, ...relevant].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}
```

- [ ] **Step 5: Delete the old static data file**

```bash
rm lib/market-insights-data.ts
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npm test -- tests/unit/market-insights.test.ts`
Expected: PASS

- [ ] **Step 7: Write the failing test for `formatRelativeTime`**

Add to `tests/unit/format.test.ts` (alongside the existing `formatPrice`/`formatArea` describes):

```typescript
describe('formatRelativeTime', () => {
  it('formats under an hour as "Just now"', () => {
    expect(formatRelativeTime(new Date(Date.now() - 10 * 60_000).toISOString())).toBe('Just now');
  });
  it('formats hours ago', () => {
    expect(formatRelativeTime(new Date(Date.now() - 2 * 3_600_000).toISOString())).toBe('2 hrs ago');
  });
  it('formats exactly one day ago as Yesterday', () => {
    expect(formatRelativeTime(new Date(Date.now() - 30 * 3_600_000).toISOString())).toBe('Yesterday');
  });
  it('formats multiple days ago', () => {
    expect(formatRelativeTime(new Date(Date.now() - 50 * 3_600_000).toISOString())).toBe('2 days ago');
  });
});
```

Also update the import line at the top of `tests/unit/format.test.ts` to `import { formatPrice, formatArea, formatRelativeTime } from '../../lib/format';`.

- [ ] **Step 8: Run test to verify it fails**

Run: `npm test -- tests/unit/format.test.ts`
Expected: FAIL — `formatRelativeTime` not exported.

- [ ] **Step 9: Implement `formatRelativeTime` and `formatPricePerSqft` in `lib/format.ts`**

Add to `lib/format.ts`:

```typescript
export function formatPricePerSqft(price: number | null, size: number | null): string {
  if (!price || !size) return '—';
  return `RM ${Math.round(price / size).toLocaleString('en-US')} psf`;
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}
```

- [ ] **Step 10: Run tests to verify they pass**

Run: `npm test -- tests/unit/format.test.ts`
Expected: PASS

- [ ] **Step 11: Build `InsightsFeed`**

```tsx
// components/public/InsightsFeed.tsx
'use client';
import { useState } from 'react';
import type { InsightItem } from '@/lib/market-insights';
import { formatRelativeTime } from '@/lib/format';

const RANGES: { label: string; hours: number }[] = [
  { label: 'Last 24 hrs', hours: 24 },
  { label: 'Last 48 hrs', hours: 48 },
  { label: 'Last 7 days', hours: 24 * 7 },
  { label: 'All time', hours: Infinity },
];

export function InsightsFeed({ items }: { items: InsightItem[] }) {
  const [rangeHours, setRangeHours] = useState(Infinity);
  const now = Date.now();
  const filtered = items.filter((item) => {
    if (rangeHours === Infinity) return true;
    const ageHours = (now - new Date(item.publishedAt).getTime()) / 3_600_000;
    return ageHours <= rangeHours;
  });

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <span className="text-xs text-navy/50">Show:</span>
        {RANGES.map((r) => (
          <button
            key={r.label}
            onClick={() => setRangeHours(r.hours)}
            className={`rounded-full px-3.5 py-2 text-xs font-medium ${rangeHours === r.hours ? 'bg-navy text-ivory' : 'border border-stone text-navy'}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <div className="flex flex-col">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-navy/40">No stories in this range.</p>
        ) : (
          filtered.map((a) => (
            <div key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-stone py-4">
              <div className="flex items-center gap-2.5">
                {a.featured && (
                  <span className="rounded bg-sand px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-navy">Featured</span>
                )}
                <div className="font-serif text-base text-navy">{a.title}</div>
              </div>
              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener" className="whitespace-nowrap text-xs text-navy/50">{a.source} · {formatRelativeTime(a.publishedAt)}</a>
              ) : (
                <span className="whitespace-nowrap text-xs text-navy/50">{a.source} · {formatRelativeTime(a.publishedAt)}</span>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
```

- [ ] **Step 12: Wire the standalone Market Insights page**

Replace `app/(public)/market-insights/page.tsx` with:

```tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { InsightsFeed } from '@/components/public/InsightsFeed';
import { fetchInsights } from '@/lib/market-insights';

export const revalidate = 1800;

export default async function MarketInsightsPage() {
  const items = (await fetchInsights()).slice(0, 15);

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-14">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-4xl text-navy">Market Insights</h1>
          <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-brick">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brick" />Live feed
          </span>
        </div>
        <p className="mt-3 max-w-lg text-sm text-navy/75">
          Curated news, rate updates, and trends shaping the Klang Valley property market.
        </p>
        <div className="my-7 h-px bg-sand" />
        <InsightsFeed items={items} />
      </div>
    </div>
  );
}
```

- [ ] **Step 13: Manual verification**

Run dev server, visit `/market-insights` — confirm the Live-feed badge pulses, the "Show:" pills filter the list by elapsed time, and at least the "Housus Journal" featured item renders even if all 3 RSS feeds are unreachable from this environment (confirms the per-feed failure isolation works).

- [ ] **Step 14: Commit**

```bash
git add package.json package-lock.json lib/market-insights.ts lib/format.ts components/public/InsightsFeed.tsx "app/(public)/market-insights/page.tsx" tests/unit/market-insights.test.ts tests/unit/format.test.ts
git rm lib/market-insights-data.ts
git commit -m "feat: replace static Market Insights with live RSS feed"
```

---

### Task 5: `QuickInquiryBar` rebuild + Home page

**Files:**
- Modify: `components/public/QuickInquiryBar.tsx`, `app/(public)/page.tsx`

**Interfaces:**
- Consumes: `submitLead`/relaxed `validateLead` (Task 3), `fetchInsights` (Task 4), `PROPERTY_FIELDS`/`PublicProperty` (Task 2).

- [ ] **Step 1: Rebuild `QuickInquiryBar`**

```tsx
// components/public/QuickInquiryBar.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitLead } from '@/lib/actions/leads';

export function QuickInquiryBar() {
  const [area, setArea] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const router = useRouter();

  function handleAreaSearch() {
    const params = new URLSearchParams();
    if (area) params.set('area', area);
    router.push(`/listings?${params.toString()}`);
  }

  async function handleSubmit(formData: FormData) {
    setStatus('submitting');
    const result = await submitLead(formData);
    if (result.ok) {
      setStatus('done');
    } else {
      setError(result.error);
      setStatus('error');
    }
  }

  if (status === 'done') {
    return (
      <div className="static flex w-full items-center justify-center border-t border-stone bg-ivory p-3.5 text-center shadow-lg md:absolute md:left-9 md:top-[514px] md:w-fit md:rounded-md md:border">
        <p className="text-sm text-navy">Thanks — we&apos;ll be in touch shortly.</p>
      </div>
    );
  }

  return (
    <form action={handleSubmit} className="static flex w-full flex-wrap items-center gap-2.5 border-t border-stone bg-ivory p-3.5 shadow-lg md:absolute md:left-9 md:top-[514px] md:w-fit md:rounded-md md:border">
      <div className="flex w-full items-center gap-2 rounded-md border border-stone px-3.5 py-1.5 md:w-56">
        <input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          placeholder="Area, e.g. Mont Kiara"
          className="flex-1 text-sm text-navy placeholder:text-slate outline-none"
        />
        <button type="button" onClick={handleAreaSearch} className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded bg-navy text-ivory">⚲</button>
      </div>
      <select name="transactionType" defaultValue="buy" className="rounded-md border border-stone px-3.5 py-1.5 text-sm text-navy">
        <option value="buy">Buy ▾</option>
        <option value="rent">Rent ▾</option>
        <option value="sell">Sell ▾</option>
      </select>
      <input name="name" placeholder="Name" required className="w-full flex-1 rounded-md border border-stone px-3.5 py-1.5 text-sm text-navy placeholder:text-slate md:w-32 md:flex-none" />
      <input name="phone" placeholder="Phone" className="w-full flex-1 rounded-md border border-stone px-3.5 py-1.5 text-sm text-navy placeholder:text-slate md:w-32 md:flex-none" />
      {error && <p className="w-full text-xs text-brick">{error}</p>}
      <button type="submit" disabled={status === 'submitting'} className="whitespace-nowrap rounded-md bg-navy px-5 py-2.5 text-sm font-medium text-ivory">Inquire →</button>
    </form>
  );
}
```

The Area field keeps its own "search this area on /listings" behavior via the ⚲ button (unchanged from before); the row's `<form>` covers Buy▾/Name/Phone and submits as a lead when "Inquire →" is clicked — matching the mockup's single-row layout while preserving the existing area-search shortcut.

- [ ] **Step 2: Rebuild the Home page**

Replace `app/(public)/page.tsx` with:

```tsx
import Link from 'next/link';
import { SiteHeader } from '@/components/public/SiteHeader';
import { PropertyCard } from '@/components/public/PropertyCard';
import { QuickInquiryBar } from '@/components/public/QuickInquiryBar';
import { fetchInsights } from '@/lib/market-insights';
import { createPublicClient } from '@/lib/supabase/public';
import { PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

export const revalidate = 60;

type Testimonial = { id: string; client_name: string; client_area: string | null; stars: number; comment: string | null };

export default async function HomePage() {
  const supabase = createPublicClient();
  const { data: newDevs, error: newDevsError } = await supabase
    .from('properties')
    .select(PROPERTY_FIELDS)
    .eq('verification_status', 'verified')
    .eq('status', 'available')
    .eq('listing_category', 'new_development')
    .limit(3);
  if (newDevsError) console.error('Failed to load new developments:', newDevsError);

  const { data: testimonials, error: testimonialsError } = await supabase
    .from('agent_reviews')
    .select('id, client_name, client_area, stars, comment')
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(3);
  if (testimonialsError) console.error('Failed to load testimonials:', testimonialsError);

  const insights = (await fetchInsights()).slice(0, 4);

  return (
    <div className="font-sans">
      <div className="relative">
        <div className="relative h-[420px] md:h-[640px]">
          <div className="absolute inset-0 bg-navy" />
          <div className="absolute inset-0 bg-gradient-to-b from-navy/0 to-navy/75" />
          <SiteHeader transparent />
          <div className="absolute bottom-10 left-6 right-6 max-w-xl font-serif text-4xl leading-tight text-ivory md:bottom-36 md:left-12 md:right-auto md:text-5xl">
            Curated Homes.<br />Timeless Investments.
          </div>
        </div>
        <QuickInquiryBar />
      </div>

      <section className="px-12 pb-8 pt-20">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-navy">New Developments</h2>
          <Link href="/new-developments" className="text-sm text-navy">View all →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(newDevs as PublicProperty[] ?? []).map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      </section>

      <section className="px-12 py-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-navy">Customer Feedbacks</h2>
          <Link href="/market-insights" className="text-sm text-navy">Read more →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        {(testimonials ?? []).length === 0 ? (
          <p className="py-8 text-center text-sm text-navy/40">New to Housus — check back soon for client feedback.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {(testimonials as Testimonial[]).map((t) => (
              <div key={t.id} className="flex flex-col gap-2.5 rounded-md border border-stone p-5">
                <div className="text-sand">{'★'.repeat(Math.round(t.stars))}</div>
                {t.comment && <p className="font-serif text-sm text-navy">&quot;{t.comment}&quot;</p>}
                <div className="flex items-center gap-1.5 text-xs text-navy/60">
                  <span>— {t.client_name}{t.client_area ? `, ${t.client_area}` : ''}</span>
                  <span title="Verified client" className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-navy">
                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#F8F6F2" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="px-12 py-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-serif text-2xl text-navy">Market Insights</h2>
            <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-brick">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brick" />Live feed
            </span>
          </div>
          <Link href="/market-insights" className="text-sm text-navy">Read more →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="flex flex-col">
          {insights.map((a) => (
            <div key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-stone py-4">
              <div className="font-serif text-base text-navy">{a.title}</div>
              <span className="whitespace-nowrap text-xs text-navy/50">{a.source}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="px-12 py-10 text-center">
        <div className="mx-auto mb-7 h-px w-32 bg-sand" />
        <p className="font-serif text-xl text-navy">&quot;Curated. Trusted. Timeless. Personal. Elevated.&quot;</p>
        <p className="mt-2.5 text-sm text-navy/60">One line on Housus&apos; approach to real estate.</p>
        <Link href="/about" className="mx-auto mt-4 block w-fit rounded-md border border-navy px-5 py-2.5 text-sm font-medium text-navy">
          Learn more about us
        </Link>
      </section>
    </div>
  );
}
```

"Recently Listed" is removed entirely (not in the mockup); "Customer Feedbacks" replaces it in the same slot, between New Developments and Market Insights.

- [ ] **Step 3: Manual verification**

Run dev server, visit `/`. Confirm: no "Recently Listed" section; "Customer Feedbacks" renders (or its empty state, if Task 1's seed inserted 0 rows); the Market Insights teaser shows the Live-feed badge and real article titles; the quick-inquiry bar's ⚲ button still navigates to `/listings?area=...`, and submitting Name+Phone+Buy via "Inquire →" succeeds (check `requests` via `execute_sql` for a new row).

- [ ] **Step 4: Commit**

```bash
git add components/public/QuickInquiryBar.tsx "app/(public)/page.tsx"
git commit -m "feat: rebuild QuickInquiryBar as a lead form, add Home Customer Feedbacks section"
```

---

### Task 6: `PropertyCard`/`AgentCard` updates + Agents page

**Files:**
- Modify: `components/public/PropertyCard.tsx`, `components/public/AgentCard.tsx`, `app/(public)/agents/page.tsx`

**Interfaces:**
- Consumes: `getListingBadge` (Task 2), `LeadForm`'s `showPreferences` (Task 3).

- [ ] **Step 1: Update `PropertyCard`**

```tsx
// components/public/PropertyCard.tsx
import Link from 'next/link';
import { getListingBadge, type PublicProperty } from '@/lib/listings';
import { formatPrice, formatArea } from '@/lib/format';

export function PropertyCard({ property }: { property: PublicProperty }) {
  const badge = getListingBadge(property);
  return (
    <Link href={`/listings/${property.id}`} className="group relative block aspect-square overflow-hidden rounded-md border border-stone">
      {property.photos[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={property.photos[0]} alt={property.title} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-stone/40" />
      )}
      <span className={`absolute left-3 top-3 rounded px-2 py-1 text-[10px] font-semibold tracking-wide ${badge.variant === 'sand' ? 'bg-sand text-navy' : 'border border-navy bg-ivory text-navy'}`}>
        {badge.text}
      </span>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/90 to-transparent p-4 pt-9">
        <div className="font-medium text-ivory">{formatPrice(property.price, property.price_max)}</div>
        <div className="text-xs text-ivory/80">{property.area}{property.size ? ` · ${formatArea(property.size)}` : ''}</div>
      </div>
    </Link>
  );
}
```

- [ ] **Step 2: Update `AgentCard`**

```tsx
// components/public/AgentCard.tsx
import Link from 'next/link';

type AgentSummary = {
  id: string;
  name: string;
  rating: number;
  coverage_areas: string[];
  specialties: string[];
  quote: string | null;
  blurb: string | null;
};

export function AgentCard({ agent }: { agent: AgentSummary }) {
  const initials = agent.name.split(' ').map((n) => n[0]).join('').slice(0, 2);
  return (
    <Link href={`/agents/${agent.id}`} className="relative rounded-lg bg-cream px-5 pb-7 pt-24 text-center">
      <div className="absolute left-1/2 top-[-35px] flex h-[70px] w-[70px] -translate-x-1/2 items-center justify-center rounded-full border-4 border-ivory bg-navy font-serif text-xl text-ivory">
        {initials}
      </div>
      <div className="font-serif text-base font-semibold text-navy">{agent.name}</div>
      <div className="mt-0.5 text-xs font-medium text-navy/70">{agent.specialties.join(', ')}</div>
      <div className="mx-auto my-3.5 h-0.5 w-10 bg-sand" />
      {agent.quote && <p className="mb-2.5 text-xs italic leading-relaxed text-navy/75">{agent.quote}</p>}
      {agent.blurb && <p className="mb-2.5 text-xs leading-relaxed text-navy/65">{agent.blurb}</p>}
      <div className="text-xs leading-relaxed text-navy/65">{agent.coverage_areas.join(' · ')}</div>
    </Link>
  );
}
```

- [ ] **Step 3: Update the Agents page query and CTA**

Replace `app/(public)/agents/page.tsx` with:

```tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { AgentCard } from '@/components/public/AgentCard';
import { LeadForm } from '@/components/public/LeadForm';
import { createPublicClient } from '@/lib/supabase/public';

export const revalidate = 60;

export default async function AgentsPage() {
  const supabase = createPublicClient();
  const { data: agents, error } = await supabase
    .from('profiles')
    .select('id, name, agent_details!agent_details_profile_id_fkey(rating, coverage_areas, specialties, quote, blurb)')
    .eq('role', 'agent')
    .eq('status', 'active');
  if (error) console.error('Failed to load agents:', error);

  type AgentRow = {
    id: string;
    name: string;
    agent_details: { rating: number | null; coverage_areas: string[] | null; specialties: string[] | null; quote: string | null; blurb: string | null } | null;
  };

  const list = ((agents ?? []) as unknown as AgentRow[]).map((a) => ({
    id: a.id,
    name: a.name,
    rating: a.agent_details?.rating ?? 0,
    coverage_areas: a.agent_details?.coverage_areas ?? [],
    specialties: a.agent_details?.specialties ?? [],
    quote: a.agent_details?.quote ?? null,
    blurb: a.agent_details?.blurb ?? null,
  }));

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-14 text-center">
        <h1 className="font-serif text-4xl text-navy">Meet the People Behind Housus</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-navy/75">
          Local expertise, personal attention. Every Housus agent is vetted for market knowledge and client care.
        </p>
        <div className="mx-auto mt-20 grid max-w-4xl grid-cols-1 gap-6 text-left sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => <AgentCard key={a.id} agent={a} />)}
        </div>
      </div>
      <div className="px-12 py-14">
        <div className="flex flex-col items-start gap-6 rounded-lg bg-cream p-11 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
          <div className="max-w-sm">
            <h2 className="font-serif text-2xl text-navy">Ready to work with one of us?</h2>
            <p className="mt-2.5 text-sm text-navy/70">Tell us what you&apos;re looking for and we&apos;ll match you with the right agent.</p>
          </div>
          <div className="w-full max-w-lg flex-1">
            <LeadForm submitLabel="Get in touch →" showMessage={false} showPreferences />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Manual verification**

Visit `/listings`, `/new-developments`, `/agents` — confirm resale listings now show a navy-outline "RESALE" badge (previously none), new-development cards show their `completion_stage` text, and agent cards show quote/blurb (or omit gracefully where seed data left them null). Confirm the Agents CTA form now has 6 fields (Name/Email/Phone/Location/Budget/SqFt).

- [ ] **Step 5: Commit**

```bash
git add components/public/PropertyCard.tsx components/public/AgentCard.tsx "app/(public)/agents/page.tsx"
git commit -m "feat: add resale badge, agent quote/blurb, richer Agents CTA form"
```

---

### Task 7: Listings page — functional filter bar

**Files:**
- Modify: `components/public/ListingsFilterBar.tsx`, `app/(public)/listings/page.tsx`

**Interfaces:**
- Consumes: `parseListingFilters` (already supports category/minPrice/maxPrice/minBeds — Task 2 unchanged this shape), `LeadForm`'s `showPreferences` (Task 3).

- [ ] **Step 1: Make the filter bar functional**

```tsx
// components/public/ListingsFilterBar.tsx
'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

const PRICE_BANDS = [
  { label: 'Any Price', min: undefined, max: undefined },
  { label: 'Under RM 1 mil', min: undefined, max: 1_000_000 },
  { label: 'RM 1–3 mil', min: 1_000_000, max: 3_000_000 },
  { label: 'RM 3 mil+', min: 3_000_000, max: undefined },
];

const BED_BANDS = [
  { label: '0+ Beds', min: undefined },
  { label: '2+ Beds', min: 2 },
  { label: '3+ Beds', min: 3 },
  { label: '4+ Beds', min: 4 },
];

export function ListingsFilterBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [area, setArea] = useState(searchParams.get('area') ?? '');

  function updateParams(next: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value); else params.delete(key);
    }
    router.push(`/listings?${params.toString()}`);
  }

  function search() {
    updateParams({ area: area || undefined });
  }

  return (
    <div className="mb-9 flex flex-wrap items-center gap-3">
      <div className="flex w-full items-center gap-2.5 rounded-md border border-stone py-2 pl-4 sm:w-auto sm:flex-1">
        <input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          onBlur={search}
          placeholder="Area, e.g. Mont Kiara"
          className="flex-1 text-sm text-navy placeholder:text-slate outline-none"
        />
        <button onClick={search} className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-ivory">⚲</button>
      </div>
      <select
        defaultValue={searchParams.get('category') ?? ''}
        onChange={(e) => updateParams({ category: e.target.value || undefined })}
        className="rounded-md border border-stone px-4 py-2.5 text-sm text-navy"
      >
        <option value="">Buy ▾</option>
        <option value="resale">Resale</option>
        <option value="new_development">New Development</option>
      </select>
      <select
        defaultValue=""
        onChange={(e) => {
          const band = PRICE_BANDS[Number(e.target.value)];
          updateParams({ minPrice: band?.min?.toString(), maxPrice: band?.max?.toString() });
        }}
        className="rounded-md border border-stone px-4 py-2.5 text-sm text-navy"
      >
        {PRICE_BANDS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}
      </select>
      <select
        defaultValue=""
        onChange={(e) => {
          const band = BED_BANDS[Number(e.target.value)];
          updateParams({ minBeds: band?.min?.toString() });
        }}
        className="rounded-md border border-stone px-4 py-2.5 text-sm text-navy"
      >
        {BED_BANDS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}
      </select>
    </div>
  );
}
```

`category` here maps directly to `ListingFilters.category` (`'resale' | 'new_development'`, already parsed by `parseListingFilters`) — note this differs from the mockup's "Buy ▾" label, which in the mockup is actually a transaction-type filter (Buy/Rent/Sell); the schema has no transaction-type column on `properties` (only `listing_category`), so this select reuses the same visual slot for the filter the schema actually supports. The mockup's "More Filters" pill is dropped — Price and Beds/Baths bands now cover the remaining schema-backed filters directly in the row.

- [ ] **Step 2: Add `showPreferences` to the Listings CTA**

In `app/(public)/listings/page.tsx`, change the `LeadForm` call:

```tsx
<LeadForm submitLabel="Notify me →" showMessage={false} showPreferences />
```

(Only that one line changes — the rest of the file is unchanged.)

- [ ] **Step 3: Manual verification**

Visit `/listings`, select a Price band and a Bed band from the new dropdowns — confirm the URL gains `minPrice`/`maxPrice`/`minBeds` params and the result grid actually narrows. Confirm the "Can't find it?" CTA now has 6 fields.

- [ ] **Step 4: Commit**

```bash
git add components/public/ListingsFilterBar.tsx "app/(public)/listings/page.tsx"
git commit -m "feat: make Listings filter bar functional (category/price/beds)"
```

---

### Task 8: Listing Detail — gallery, extended fields, recommended agents, compare-similar

**Files:**
- Create: `components/public/PhotoGallery.tsx`, `components/public/CompareSimilar.tsx`, `lib/compare-storage.ts`
- Modify: `components/public/CompareToggle.tsx`, `app/(public)/listings/[id]/page.tsx`

**Interfaces:**
- Consumes: `getListingBadge`, `UnitType` (Task 2), `LeadForm`'s `showPreferences` (Task 3).
- Produces: `readCompareSelection`/`toggleCompareSelection`/`removeFromCompareSelection` — consumed by Task 9's `CompareTable`.

- [ ] **Step 1: Extract shared compare-selection storage**

```typescript
// lib/compare-storage.ts
const STORAGE_KEY = 'housus-compare';

export function readCompareSelection(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function toggleCompareSelection(propertyId: string): string[] {
  const current = readCompareSelection();
  const next = current.includes(propertyId)
    ? current.filter((id) => id !== propertyId)
    : [...current, propertyId].slice(-3);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function removeFromCompareSelection(propertyId: string): string[] {
  const next = readCompareSelection().filter((id) => id !== propertyId);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
```

- [ ] **Step 2: Refactor `CompareToggle` to use it**

```tsx
// components/public/CompareToggle.tsx
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { readCompareSelection, toggleCompareSelection } from '@/lib/compare-storage';

export function CompareToggle({ propertyId }: { propertyId: string }) {
  const [selected, setSelected] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => setSelected(readCompareSelection()), []);

  const isSelected = selected.includes(propertyId);

  return (
    <div className="flex items-center justify-between">
      <button
        onClick={() => setSelected(toggleCompareSelection(propertyId))}
        className={`rounded-md border px-4 py-2 text-sm font-medium ${isSelected ? 'border-navy bg-navy text-ivory' : 'border-stone text-navy'}`}
      >
        {isSelected ? '✓ Selected to compare' : 'Add to compare'}
      </button>
      {selected.length > 1 && (
        <button
          onClick={() => router.push(`/compare?ids=${selected.join(',')}`)}
          className="rounded-md bg-navy px-4.5 py-2 text-sm font-medium text-ivory"
        >
          Compare Selected ({selected.length}) →
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Build `PhotoGallery`**

```tsx
// components/public/PhotoGallery.tsx
'use client';
import { useState } from 'react';

export function PhotoGallery({ photos, alt }: { photos: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  if (photos.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photos[active]} alt={alt} className="h-[340px] w-full max-w-[600px] rounded-md object-cover" />
      {photos.length > 1 && (
        <div className="flex gap-2">
          {photos.map((src, i) => (
            <button key={src} onClick={() => setActive(i)} className={`h-16 w-20 flex-shrink-0 overflow-hidden rounded border-2 ${i === active ? 'border-navy' : 'border-transparent'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Build `CompareSimilar`**

```tsx
// components/public/CompareSimilar.tsx
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { PublicProperty } from '@/lib/listings';
import { formatPrice, formatArea } from '@/lib/format';
import { readCompareSelection, toggleCompareSelection } from '@/lib/compare-storage';

export function CompareSimilar({ properties }: { properties: PublicProperty[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => setSelected(readCompareSelection()), []);

  if (properties.length === 0) return null;

  return (
    <section className="mt-14">
      <h2 className="mb-4 font-serif text-2xl text-navy">Compare Similar Properties</h2>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {properties.map((p) => {
          const isSelected = selected.includes(p.id);
          return (
            <div key={p.id} className="rounded-md border border-stone p-3">
              <Link href={`/listings/${p.id}`} className="block">
                {p.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photos[0]} alt={p.title} className="mb-2 h-32 w-full rounded object-cover" />
                ) : (
                  <div className="mb-2 h-32 w-full rounded bg-stone/40" />
                )}
                <div className="text-sm font-medium text-navy">{formatPrice(p.price, p.price_max)}</div>
                <div className="text-xs text-navy/60">{p.area}{p.size ? ` · ${formatArea(p.size)}` : ''}</div>
              </Link>
              <label className="mt-2 flex items-center gap-2 text-xs text-navy">
                <input type="checkbox" checked={isSelected} onChange={() => setSelected(toggleCompareSelection(p.id))} />
                Select to compare
              </label>
            </div>
          );
        })}
      </div>
      {selected.length > 1 && (
        <button
          onClick={() => router.push(`/compare?ids=${selected.join(',')}`)}
          className="mt-5 rounded-md bg-navy px-4.5 py-2 text-sm font-medium text-ivory"
        >
          Compare Selected ({selected.length}) →
        </button>
      )}
    </section>
  );
}
```

- [ ] **Step 5: Rebuild the Listing Detail page**

Replace `app/(public)/listings/[id]/page.tsx` with:

```tsx
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';
import { CompareToggle } from '@/components/public/CompareToggle';
import { PhotoGallery } from '@/components/public/PhotoGallery';
import { CompareSimilar } from '@/components/public/CompareSimilar';
import { createPublicClient } from '@/lib/supabase/public';
import { formatPrice, formatArea } from '@/lib/format';
import { PROPERTY_FIELDS, getListingBadge, type PublicProperty, type UnitType } from '@/lib/listings';

export const revalidate = 60;

type AgentSummary = { id: string; name: string; response_time_avg: number | null };

export default async function ListingDetailPage({ params }: { params: { id: string } }) {
  const supabase = createPublicClient();
  const { data: property, error: propertyError } = await supabase.from('properties').select(PROPERTY_FIELDS).eq('id', params.id).eq('verification_status', 'verified').eq('status', 'available').maybeSingle();
  if (propertyError) console.error('Failed to load property:', propertyError);
  if (!property) notFound();
  const p = property as PublicProperty;
  const badge = getListingBadge(p);

  const agents: AgentSummary[] = [];
  if (p.listed_by_agent_id) {
    const { data: primary, error: primaryError } = await supabase.from('profiles').select('id, name').eq('id', p.listed_by_agent_id).maybeSingle();
    if (primaryError) console.error('Failed to load agent:', primaryError);
    if (primary) {
      const { data: primaryDetails, error: primaryDetailsError } = await supabase
        .from('agent_details')
        .select('response_time_avg, coverage_areas')
        .eq('profile_id', p.listed_by_agent_id)
        .maybeSingle();
      if (primaryDetailsError) console.error('Failed to load agent details:', primaryDetailsError);
      agents.push({ id: primary.id, name: primary.name, response_time_avg: primaryDetails?.response_time_avg ?? null });

      const firstArea = primaryDetails?.coverage_areas?.[0];
      if (firstArea) {
        const { data: similar, error: similarError } = await supabase
          .from('agent_details')
          .select('response_time_avg, profiles!agent_details_profile_id_fkey(id, name)')
          .contains('coverage_areas', [firstArea])
          .neq('profile_id', p.listed_by_agent_id)
          .limit(1);
        if (similarError) console.error('Failed to load similar agent:', similarError);
        const other = (similar ?? [])[0] as unknown as { response_time_avg: number | null; profiles: { id: string; name: string } | null } | undefined;
        if (other?.profiles) {
          agents.push({ id: other.profiles.id, name: other.profiles.name, response_time_avg: other.response_time_avg ?? null });
        }
      }
    }
  }

  const { data: similarData, error: similarPropsError } = await supabase
    .from('properties')
    .select(PROPERTY_FIELDS)
    .eq('verification_status', 'verified')
    .eq('status', 'available')
    .eq('area', p.area)
    .neq('id', p.id)
    .limit(3);
  if (similarPropsError) console.error('Failed to load similar properties:', similarPropsError);
  const similarProperties = (similarData ?? []) as PublicProperty[];

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-8">
        <span className={`mb-3 inline-block rounded px-2 py-1 text-[10px] font-semibold tracking-wide ${badge.variant === 'sand' ? 'bg-sand text-navy' : 'border border-navy text-navy'}`}>
          {badge.text}
        </span>
        <PhotoGallery photos={p.photos} alt={p.title} />

        <div className="mt-7 flex flex-col gap-10 md:flex-row">
          <div className="flex-[1.3]">
            <h1 className="font-serif text-3xl text-navy">{p.title}</h1>
            <div className="my-4 h-px bg-stone" />
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <Field label="Location" value={p.area} />
              <Field label="Price" value={formatPrice(p.price, p.price_max)} />
              {p.size && <Field label="Built-up" value={formatArea(p.size)} />}
              {p.bedrooms !== null && <Field label="Bedrooms" value={String(p.bedrooms)} />}
              {p.bathrooms !== null && <Field label="Bathrooms" value={String(p.bathrooms)} />}
              {p.tenure && <Field label="Tenure" value={p.tenure} />}
              {p.developer && <Field label="Developer" value={p.developer} />}
              {p.maintenance_fee !== null && <Field label="Maintenance Fee" value={`RM ${p.maintenance_fee.toFixed(2)} psf/mo`} />}
            </div>
            {p.description && (
              <>
                <div className="mb-2 mt-5 text-xs font-medium uppercase tracking-wide text-navy/50">Description</div>
                <p className="text-sm leading-relaxed text-navy/85">{p.description}</p>
              </>
            )}
            {p.unit_types && p.unit_types.length > 0 && <UnitTypesTable unitTypes={p.unit_types} />}
            {p.amenities.length > 0 && <AmenitiesList amenities={p.amenities} />}
          </div>
          <div className="flex flex-1 flex-col gap-5">
            <div className="rounded-md border border-stone p-5 shadow-sm">
              <div className="mb-3 text-sm font-medium text-navy">Request this property</div>
              <LeadForm propertyId={p.id} showPreferences />
            </div>
            {agents.length > 0 && (
              <div className="border-t border-stone pt-4">
                <div className="mb-3 text-xs font-medium uppercase tracking-wide text-navy/50">Recommended Agents</div>
                <div className="flex flex-col gap-3">
                  {agents.map((agent) => (
                    <div key={agent.id} className="flex items-center gap-3">
                      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-navy font-serif text-ivory">
                        {agent.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-navy">{agent.name}</div>
                        <div className="text-xs text-sand">
                          {agent.response_time_avg ? `Responds ~${agent.response_time_avg}hr` : 'Housus agent'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <CompareToggle propertyId={p.id} />
          </div>
        </div>

        <CompareSimilar properties={similarProperties} />
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-navy/50">{label}</div>
      <div className="text-sm text-navy">{value}</div>
    </div>
  );
}

function UnitTypesTable({ unitTypes }: { unitTypes: UnitType[] }) {
  return (
    <div className="mt-6">
      <div className="mb-2 text-xs font-medium uppercase tracking-wide text-navy/50">Unit Types</div>
      <table className="w-full text-left text-sm text-navy">
        <thead>
          <tr className="border-b border-stone text-xs uppercase tracking-wide text-navy/50">
            <th className="py-2 font-medium">Type</th>
            <th className="py-2 font-medium">Size</th>
            <th className="py-2 font-medium">Price</th>
          </tr>
        </thead>
        <tbody>
          {unitTypes.map((u) => (
            <tr key={u.type} className="border-b border-stone/60">
              <td className="py-2">{u.type}</td>
              <td className="py-2">{formatArea(u.size)}</td>
              <td className="py-2">{formatPrice(u.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AmenitiesList({ amenities }: { amenities: string[] }) {
  return (
    <div className="mt-6">
      <div className="mb-2 text-xs font-medium uppercase tracking-wide text-navy/50">Amenities</div>
      <div className="flex flex-wrap gap-2">
        {amenities.map((a) => (
          <span key={a} className="rounded-full border border-stone px-3 py-1 text-xs text-navy">{a}</span>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Run the full test suite**

Run: `npm test`
Expected: PASS (no test covers this page directly, but confirms the `compare-storage` extraction didn't break `CompareToggle`'s existing behavior indirectly through any shared import)

- [ ] **Step 7: Manual verification**

Visit a real `/listings/<id>` for a new-development listing — confirm the badge, photo gallery (if multiple photos, thumbnails swap the primary image), Tenure/Developer/Maintenance Fee fields, Unit Types table, Amenities tags, 7-field request form, "Recommended Agents" (1 or 2, depending on seed data), and "Compare Similar Properties" grid (checkboxes toggle localStorage, "Compare Selected" button appears at 2+, navigates to `/compare?ids=...`).

- [ ] **Step 8: Commit**

```bash
git add lib/compare-storage.ts components/public/CompareToggle.tsx components/public/PhotoGallery.tsx components/public/CompareSimilar.tsx "app/(public)/listings/[id]/page.tsx"
git commit -m "feat: add photo gallery, extended fields, recommended agents, compare-similar to Listing Detail"
```

---

### Task 9: Compare page — 11 rows, photos, View/Remove

**Files:**
- Create: `components/public/CompareTable.tsx`
- Modify: `app/(public)/compare/page.tsx`

**Interfaces:**
- Consumes: `getListingBadge` (Task 2), `formatPricePerSqft` (Task 4), `removeFromCompareSelection` (Task 8).

- [ ] **Step 1: Build `CompareTable`**

```tsx
// components/public/CompareTable.tsx
'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getListingBadge, type PublicProperty } from '@/lib/listings';
import { formatPrice, formatArea, formatPricePerSqft } from '@/lib/format';
import { removeFromCompareSelection } from '@/lib/compare-storage';

const ROWS: { label: string; render: (p: PublicProperty) => string }[] = [
  { label: 'Price', render: (p) => formatPrice(p.price, p.price_max) },
  { label: 'Location', render: (p) => p.area },
  { label: 'Built-up', render: (p) => (p.size ? formatArea(p.size) : '—') },
  { label: 'Price/sqft', render: (p) => formatPricePerSqft(p.price, p.size) },
  { label: 'Layout', render: (p) => (p.bedrooms !== null && p.bathrooms !== null ? `${p.bedrooms} bed · ${p.bathrooms} bath` : '—') },
  { label: 'Tenure', render: (p) => p.tenure ?? '—' },
  { label: 'Maintenance', render: (p) => (p.maintenance_fee !== null ? `RM ${p.maintenance_fee.toFixed(2)} psf/mo` : '—') },
  { label: 'Nearest Transit', render: (p) => p.nearest_transit ?? '—' },
  { label: 'Rental Yield', render: (p) => (p.rental_yield !== null ? `${p.rental_yield.toFixed(1)}%` : '—') },
  { label: 'Status', render: (p) => (p.listing_category === 'new_development' ? (p.completion_stage ?? '—') : (p.status === 'available' ? 'Available' : p.status)) },
  { label: 'Highlight', render: (p) => p.highlight ?? '—' },
];

export function CompareTable({ properties }: { properties: PublicProperty[] }) {
  const router = useRouter();

  function handleRemove(id: string) {
    removeFromCompareSelection(id);
    const remaining = properties.filter((p) => p.id !== id).map((p) => p.id);
    router.push(remaining.length ? `/compare?ids=${remaining.join(',')}` : '/listings');
  }

  return (
    <div className="overflow-x-auto">
      <div
        className="grid"
        style={{
          gridTemplateColumns: `140px repeat(${properties.length}, minmax(160px, 1fr))`,
          minWidth: `${140 + properties.length * 160}px`,
        }}
      >
        <div />
        {properties.map((p) => {
          const badge = getListingBadge(p);
          return (
            <div key={p.id} className="mt-3.5">
              {p.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photos[0]} alt={p.title} className="mb-2 h-24 w-full rounded object-cover" />
              ) : (
                <div className="mb-2 h-24 w-full rounded bg-stone/40" />
              )}
              <span className={`mb-1 inline-block rounded px-2 py-0.5 text-[9px] font-semibold tracking-wide ${badge.variant === 'sand' ? 'bg-sand text-navy' : 'border border-navy text-navy'}`}>
                {badge.text}
              </span>
              <div className="font-serif text-lg text-navy">{p.title}</div>
            </div>
          );
        })}
        {ROWS.map((row) => (
          <RowCells key={row.label} row={row} properties={properties} />
        ))}
        <div />
        {properties.map((p) => (
          <div key={p.id} className="flex gap-2 border-t border-stone py-3.5">
            <Link href={`/listings/${p.id}`} className="rounded-md border border-navy px-3 py-1.5 text-xs font-medium text-navy">View listing</Link>
            <button onClick={() => handleRemove(p.id)} className="rounded-md border border-brick px-3 py-1.5 text-xs font-medium text-brick">Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function RowCells({ row, properties }: { row: { label: string; render: (p: PublicProperty) => string }; properties: PublicProperty[] }) {
  return (
    <>
      <div className="self-center border-t border-stone py-3.5 text-xs font-medium uppercase tracking-wide text-navy/50">{row.label}</div>
      {properties.map((p) => (
        <div key={p.id} className="border-t border-stone py-3.5 text-sm text-navy/80">{row.render(p)}</div>
      ))}
    </>
  );
}
```

- [ ] **Step 2: Slim down the Compare page**

Replace `app/(public)/compare/page.tsx` with:

```tsx
import Link from 'next/link';
import { SiteHeader } from '@/components/public/SiteHeader';
import { CompareTable } from '@/components/public/CompareTable';
import { createPublicClient } from '@/lib/supabase/public';
import { PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

export default async function ComparePage({ searchParams }: { searchParams: { ids?: string } }) {
  const ids = (searchParams.ids ?? '').split(',').filter(Boolean);
  const supabase = createPublicClient();
  const { data, error } = ids.length
    ? await supabase.from('properties').select(PROPERTY_FIELDS).in('id', ids)
    : { data: [], error: null };
  if (error) console.error('Failed to load properties for comparison:', error);
  const properties = (data ?? []) as PublicProperty[];

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-8">
        <Link href="/listings" className="text-sm text-navy/60 underline">← Back to listings</Link>
        <h1 className="mt-1.5 font-serif text-3xl text-navy">Compare Properties</h1>
        <div className="my-3 h-px bg-sand" />
        {properties.length === 0 ? (
          <p className="py-12 text-center text-sm text-navy/40">Select properties from a listing page to compare them here.</p>
        ) : (
          <CompareTable properties={properties} />
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Manual verification**

Visit `/compare?ids=<id1>,<id2>` with two real property ids — confirm 11 rows, photo + badge per column, and that "Remove" drops a column and updates the URL (or redirects to `/listings` if removing the last one).

- [ ] **Step 4: Commit**

```bash
git add components/public/CompareTable.tsx "app/(public)/compare/page.tsx"
git commit -m "feat: expand Compare page to 11 rows with photos, badges, view/remove actions"
```

---

### Task 10: About page — hero/story photos, Journey timeline

**Files:**
- Create: `components/public/JourneyTimeline.tsx`
- Modify: `app/(public)/about/page.tsx`

**Interfaces:**
- Consumes: `LeadForm`'s `showPreferences` (Task 3).

- [ ] **Step 1: Build `JourneyTimeline`**

```tsx
// components/public/JourneyTimeline.tsx
const STAGES = [
  { label: 'Consultation', description: 'We learn your goals, budget, and timeline.' },
  { label: 'MM2H Advisory', description: 'Guidance on residency and cross-border ownership, if relevant.' },
  { label: 'Renovation', description: 'Trusted contractors bring the space to your standard.' },
  { label: 'Property Management', description: 'Ongoing upkeep, tenant sourcing, and reporting.' },
  { label: 'Rental / Sale', description: 'We handle the exit — lease it out or list it for sale.' },
];

export function JourneyTimeline() {
  return (
    <div className="relative py-10">
      <svg viewBox="0 0 1000 40" className="absolute left-0 top-[38px] hidden w-full sm:block" preserveAspectRatio="none">
        <line x1="50" y1="20" x2="950" y2="20" stroke="#D9D7D2" strokeWidth={2} />
        <line
          x1="50" y1="20" x2="950" y2="20" stroke="#D8C6A6" strokeWidth={2}
          strokeDasharray={900} strokeDashoffset={900}
          style={{ animation: 'housusJourneyDraw 2.4s ease-out forwards' }}
        />
      </svg>
      <style>{`
        @keyframes housusJourneyDraw { to { stroke-dashoffset: 0; } }
        @keyframes housusJourneyPulse { from { transform: scale(0.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
      `}</style>
      <div className="relative grid grid-cols-1 gap-8 sm:grid-cols-5 sm:gap-4">
        {STAGES.map((stage, i) => (
          <div key={stage.label} className="flex flex-col items-center text-center">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full bg-navy font-serif text-sm text-ivory"
              style={{ animation: `housusJourneyPulse 0.5s ease-out ${i * 0.4}s backwards` }}
            >
              {i + 1}
            </div>
            <div className="mt-3 text-sm font-medium text-navy">{stage.label}</div>
            <p className="mt-1 max-w-[160px] text-xs leading-relaxed text-navy/60">{stage.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update the About page**

Replace `app/(public)/about/page.tsx` with:

```tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';
import { JourneyTimeline } from '@/components/public/JourneyTimeline';

const ESSENCE = [
  { n: '01', label: 'Vision', headline: 'To be the name you trust with your most important property decisions.' },
  { n: '02', label: 'Mission', headline: 'To make buying, selling, or renting a home feel simple and stress-free.' },
  { n: '03', label: 'Values', headline: 'Honesty, care, and a personal touch, together with you.' },
];

const HERO_PHOTO = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80';
const STORY_PHOTO = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80';

export default function AboutPage() {
  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="relative flex h-[300px] flex-col justify-center overflow-hidden px-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO_PHOTO} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-navy/70" />
        <h1 className="relative font-serif text-4xl text-ivory">About Housus</h1>
        <p className="relative mt-3 text-sm uppercase tracking-widest text-sand">A New Standard For KL Real Estate</p>
      </div>

      <div className="flex flex-col gap-8 px-12 py-14 md:flex-row md:items-center">
        <div className="flex-1">
          <p className="font-serif text-2xl italic text-navy">
            &quot;Buying or selling a home deserves the same care and discretion as any major life decision.&quot;
          </p>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-navy/75">
            What began as three partners working closely with a handful of clients has grown into a boutique agency
            trusted across Kuala Lumpur — but the approach hasn&apos;t changed. Our agents pair local market expertise
            with a quiet, personal approach, curating properties and guidance for clients who value substance over noise.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={STORY_PHOTO} alt="" className="h-[220px] w-full rounded-md object-cover md:h-[280px] md:w-[320px] md:flex-shrink-0" />
      </div>

      <div className="px-12">
        <div className="mb-11 h-px bg-sand" />
        <h2 className="mb-9 max-w-xl font-serif text-3xl text-navy">We know how much this decision means to you</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {ESSENCE.map((e) => (
            <div key={e.n} className="rounded-lg bg-cream p-9">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-navy font-serif text-ivory">{e.n}</div>
              <div className="text-xs font-medium uppercase tracking-widest text-navy/60">{e.label}</div>
              <p className="mt-2.5 font-serif text-lg leading-snug text-navy">{e.headline}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-12">
        <div className="my-11 h-px bg-sand" />
        <h2 className="mb-2 text-center font-serif text-2xl text-navy">The Housus Journey</h2>
        <JourneyTimeline />
      </div>

      <div className="flex justify-center px-12 py-14">
        <div className="w-full max-w-2xl rounded-lg bg-cream p-10 text-center">
          <h2 className="font-serif text-2xl text-navy">Start your journey</h2>
          <p className="my-3 text-sm text-navy/65">Tell us a little about what you need and an agent will reach out.</p>
          <div className="text-left">
            <LeadForm submitLabel="Start your journey →" showMessage={false} showPreferences />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Manual verification**

Visit `/about` — confirm the hero photo renders behind the title with a navy overlay, the story photo appears beside the intro paragraph (stacked on mobile via `md:flex-row`), the Journey timeline's 5 numbered stages animate in on load (line draws left-to-right, nodes pop in staggered), and the CTA form has 6 fields.

- [ ] **Step 4: Commit**

```bash
git add components/public/JourneyTimeline.tsx "app/(public)/about/page.tsx"
git commit -m "feat: add About hero/story photos and Housus Journey timeline"
```

---

## Self-Review Notes

- **Spec coverage:** Every per-page section in the spec (Home, Listings, Listing Detail, Agents, Market Insights, About, Compare) maps to a task above; New Developments/Agent Detail/Contact are explicitly out of scope per the spec and untouched.
- **Type consistency:** `PublicProperty` (Task 2) is the single extended type every later task imports — `getListingBadge`, `PropertyCard`, `CompareTable`, and the Listing Detail page all consume the same shape. `LeadForm`'s `showPreferences` prop name is identical across Tasks 6, 7, 8, 10.
- **No placeholders:** every step above contains complete, runnable code; the two known scope gaps (`preferredLocation`/`budgetRange`/`squareFt` not persisted to `requests`, no CMS for Housus Journal) are explicitly named, matching the spec's own "Open Items Deferred" section, not left as vague TODOs.

## After This Plan

Remaining follow-ups: the CRM-side plan (Client Record + Agent Profile, Team View + Approvals, Admin Console) still needs its own spec/plan — when it's written, Agent Profile should include edit fields for `agent_details.quote`/`blurb` (added here, currently SQL-only), and Admin Console/Client Record should account for editing `properties.tenure`/`developer`/`completion_stage`/`unit_types`/`amenities`/etc. (also added here, also currently SQL-only).
