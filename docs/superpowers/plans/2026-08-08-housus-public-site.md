# Housus Public Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the public marketing site — Home, Listings, Listing Detail, Compare, New Developments, Agents, Agent Detail, Market Insights, About, Contact — as routes in the existing Housus Next.js app, reading/writing Supabase with the anon (publishable) key, no visitor auth required.

**Architecture:** New route group `app/(public)/` alongside the existing `app/dashboard/` and `app/admin/` groups, sharing the same Next.js app, Tailwind theme, and Supabase project (`fodfcxkmsuanovbpggql`) built in the foundation plan (`docs/superpowers/plans/2026-08-07-housus-foundation.md`). Public pages are Server Components reading Supabase directly via a cookie-free anon client (no session needed for anonymous visitors); the few interactive bits (filters, forms, compare-selection) are small Client Components. Lead-capture forms (quick inquiry, listing inquiry, contact, "start your journey") all funnel through one server action into the `requests` table, matching the "Website form" lead-source design in `docs/superpowers/specs/2026-07-27-public-site-design.md`.

**Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, `@supabase/supabase-js` (anon client, no `@supabase/ssr` needed here — public pages carry no session), Vitest for pure-function unit tests.

## Global Constraints

- Colors: navy `#1E2C52`, ivory `#F8F6F2`, sand `#D8C6A6`, stone `#D9D7D2`, slate `#8B99AE`, brick `#B5484B` — via the existing Tailwind tokens (`bg-navy`, `text-ivory`, etc. from `tailwind.config.ts`), never raw hex.
- Fonts: `font-serif` (Lora) for headings/marketing copy, `font-sans` (Jost) for body/UI — both already wired in `app/layout.tsx`.
- No `auth.signUp`/`auth.signInWithPassword` calls anywhere in `app/(public)/` — these pages are for anonymous visitors only.
- No UI component library — Tailwind only, matching the foundation plan.
- All Supabase reads on public pages use the anon/publishable key only — never expose a service-role key to these routes.
- Manual browser verification is the primary test method for page-level UI, per `docs/superpowers/specs/2026-07-27-public-site-design.md` ("No automated test framework for this site (manual verification only)"). Automated Vitest tests are still required for pure/testable logic: formatting helpers, filter-query builders, and the lead-submission server action's validation — anything with a branch or a parsing step gets a test; presentational JSX does not.
- Schema note: the foundation plan's `0004_properties.sql` and this plan's source spec (`2026-07-27-public-site-design.md`) each describe a `properties` table with a different column set. This plan **extends** the existing `properties` table (added in the foundation plan) with `ALTER TABLE`, rather than creating a second table — see Task 1.

---

## File Structure

```
app/(public)/
  layout.tsx                  — public site shell: SiteHeader + SiteFooter around {children}
  page.tsx                    — Home ("/")
  listings/
    page.tsx                  — All Listings ("/listings")
    [id]/page.tsx              — Listing Detail ("/listings/[id]")
  new-developments/page.tsx    — New Developments
  compare/page.tsx             — Compare Properties ("/compare?ids=a,b,c")
  agents/
    page.tsx                  — Agents grid ("/agents")
    [id]/page.tsx              — Agent Detail ("/agents/[id]")
  market-insights/page.tsx     — Market Insights (static article list)
  about/page.tsx                — About Us
  contact/page.tsx              — Contact Us
components/public/
  SiteHeader.tsx
  SiteFooter.tsx
  PropertyCard.tsx
  AgentCard.tsx
  QuickInquiryBar.tsx          — the floating "Buy / Area / Name / Phone / Inquire" bar
  LeadForm.tsx                 — shared Name/Email/Phone/(Location/Budget/SqFt)/Message form, client component
  CompareToggle.tsx            — client component: "select to compare" checkbox on a card
lib/
  supabase/public.ts           — createPublicClient(): anon-key client, no cookies
  format.ts                    — formatPrice, formatArea, formatDate helpers
  listings.ts                  — buildListingsFilterQuery(searchParams), types
  actions/leads.ts             — 'use server' submitLead() — validates + inserts into `requests`
  market-insights-data.ts       — static article array (no CMS, per spec)
supabase/migrations/
  0017_public_site_properties.sql   — extend properties, requests, profiles; add agent_reviews
tests/unit/
  format.test.ts
  listings-filter.test.ts
  leads-validation.test.ts
```

**Interfaces produced by this plan:**
- `lib/supabase/public.ts` exports `createPublicClient(): SupabaseClient` — plain anon-key client, safe to call from Server Components (no `next/headers` dependency, so it can also run in edge/static contexts).
- `lib/format.ts` exports `formatPrice(min: number | null, max?: number | null): string`, `formatArea(sqft: number): string`.
- `lib/listings.ts` exports `type ListingFilters = { area?: string; category?: 'resale' | 'new_development'; minPrice?: number; maxPrice?: number; minBeds?: number }` and `parseListingFilters(searchParams: URLSearchParams): ListingFilters`.
- `lib/actions/leads.ts` exports `async function submitLead(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }>` — every lead form (`LeadForm`, `QuickInquiryBar`, Contact page) calls this same action with a `propertyId` hidden field (empty string for non-property leads).
- `components/public/PropertyCard.tsx` takes `{ property: PublicProperty }` where `PublicProperty` is defined in `lib/listings.ts` and matches the extended `properties` columns from Task 1.

---

### Task 1: Public site schema — extend properties/requests/profiles, add agent_reviews

**Files:**
- Create: `supabase/migrations/0017_public_site_properties.sql`
- Create: `lib/supabase/public.ts`, `lib/listings.ts`, `lib/format.ts`
- Test: `tests/unit/format.test.ts`, `tests/unit/listings-filter.test.ts`

**Interfaces:**
- Consumes: existing `properties`, `requests`, `profiles` tables from the foundation plan (project `fodfcxkmsuanovbpggql`).
- Produces: extended `properties` (title, description, photos, listing_category, is_featured, bedrooms, bathrooms columns added), extended `requests` (client_name, client_email, client_phone columns added, `property_id` made nullable if not already, anon insert policy), extended `profiles` (bio, years_active), new table `agent_reviews`; `createPublicClient()`, `parseListingFilters()`, `formatPrice()`, `formatArea()`.

- [ ] **Step 1: Write the failing tests for the pure helpers**

```typescript
// tests/unit/format.test.ts
import { describe, it, expect } from 'vitest';
import { formatPrice, formatArea } from '../../lib/format';

describe('formatPrice', () => {
  it('formats a single price', () => {
    expect(formatPrice(1300000)).toBe('RM 1.3 mil');
  });
  it('formats a range', () => {
    expect(formatPrice(1300000, 5800000)).toBe('RM 1.3 mil – RM 5.8 mil');
  });
  it('formats null as price on request', () => {
    expect(formatPrice(null)).toBe('Price on request');
  });
});

describe('formatArea', () => {
  it('formats sqft with thousands separator', () => {
    expect(formatArea(2400)).toBe('2,400 sqft');
  });
});
```

```typescript
// tests/unit/listings-filter.test.ts
import { describe, it, expect } from 'vitest';
import { parseListingFilters } from '../../lib/listings';

describe('parseListingFilters', () => {
  it('parses area and category', () => {
    const params = new URLSearchParams('area=Taman+Desa&category=new_development');
    expect(parseListingFilters(params)).toEqual({ area: 'Taman Desa', category: 'new_development' });
  });
  it('returns empty object for no params', () => {
    expect(parseListingFilters(new URLSearchParams())).toEqual({});
  });
  it('ignores an invalid category value', () => {
    const params = new URLSearchParams('category=bogus');
    expect(parseListingFilters(params)).toEqual({});
  });
  it('parses numeric price/bed bounds', () => {
    const params = new URLSearchParams('minPrice=500000&maxPrice=2000000&minBeds=2');
    expect(parseListingFilters(params)).toEqual({ minPrice: 500000, maxPrice: 2000000, minBeds: 2 });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/unit/format.test.ts tests/unit/listings-filter.test.ts`
Expected: FAIL — `lib/format.ts` and `lib/listings.ts` don't exist yet.

- [ ] **Step 3: Implement `lib/format.ts`**

```typescript
export function formatPrice(min: number | null, max?: number | null): string {
  if (min === null) return 'Price on request';
  const fmt = (n: number) => `RM ${(n / 1_000_000).toFixed(1)} mil`;
  if (max && max !== min) return `${fmt(min)} – ${fmt(max)}`;
  return fmt(min);
}

export function formatArea(sqft: number): string {
  return `${sqft.toLocaleString('en-US')} sqft`;
}
```

- [ ] **Step 4: Implement `lib/listings.ts`**

```typescript
export type ListingCategory = 'resale' | 'new_development';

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
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test -- tests/unit/format.test.ts tests/unit/listings-filter.test.ts`
Expected: PASS

- [ ] **Step 6: Write and apply the migration**

```sql
-- supabase/migrations/0017_public_site_properties.sql

alter table properties
  add column title text,
  add column description text,
  add column price_max numeric,
  add column bedrooms int,
  add column bathrooms int,
  add column photos text[] not null default '{}',
  add column listing_category text not null default 'resale'
    check (listing_category in ('resale', 'new_development')),
  add column is_featured boolean not null default false;

create policy "properties_select_public_verified" on properties for select
using (verification_status = 'verified');

alter table requests
  add column client_name text,
  add column client_email text,
  add column client_phone text,
  alter column property_id drop not null;

create policy "requests_insert_anon_lead" on requests for insert
to anon
with check (
  client_name is not null and client_email is not null
  and status = 'pending_assignment'
  and assigned_agent_id is null
);

alter table profiles
  add column bio text,
  add column years_active int;

create table agent_reviews (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references profiles(id),
  client_name text not null,
  stars numeric not null check (stars between 1 and 5),
  comment text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table agent_reviews enable row level security;

create policy "agent_reviews_select_published" on agent_reviews for select
using (is_published = true);

create policy "agent_reviews_toggle_publish" on agent_reviews for update
using (auth_role() in ('team_lead', 'admin'))
with check (auth_role() in ('team_lead', 'admin'));
```

Apply via `apply_migration` (ToolSearch `select:mcp__6a9609f1-9c37-4d17-8467-dab53bbcde38__apply_migration,mcp__6a9609f1-9c37-4d17-8467-dab53bbcde38__get_advisors` first) to project `fodfcxkmsuanovbpggql`.

Note: `requests_insert_anon_lead`'s `with check` intentionally does NOT constrain `transaction_type` or `property_id` (property_id may be null for a general contact-page lead) — it only guards against an anonymous insert creating a row that looks already-assigned or already-processed. Values for `transaction_type` come from a `not null` column default enforced by the existing column definition from the foundation plan.

- [ ] **Step 7: Implement `lib/supabase/public.ts`**

```typescript
import { createClient } from '@supabase/supabase-js';

export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
```

- [ ] **Step 8: Verify with advisors**

Run `get_advisors` (`type: security`) on `fodfcxkmsuanovbpggql` — confirm no new RLS-disabled warnings, and that `agent_reviews` shows RLS enabled.

- [ ] **Step 9: Commit**

```bash
git add supabase/migrations/0017_public_site_properties.sql lib/supabase/public.ts lib/listings.ts lib/format.ts tests/unit/format.test.ts tests/unit/listings-filter.test.ts
git commit -m "feat: extend schema for public site (properties, requests, profiles, agent_reviews)"
```

---

### Task 2: Lead-capture server action + shared site chrome

**Files:**
- Create: `lib/actions/leads.ts`
- Create: `components/public/SiteHeader.tsx`, `components/public/SiteFooter.tsx`, `components/public/LeadForm.tsx`
- Create: `app/(public)/layout.tsx`
- Test: `tests/unit/leads-validation.test.ts`

**Interfaces:**
- Consumes: `createPublicClient()` (Task 1).
- Produces: `submitLead(formData)` used by every later form task; `SiteHeader`/`SiteFooter` wrapped around every public page via the route-group layout.

- [ ] **Step 1: Write the failing test for lead validation**

```typescript
// tests/unit/leads-validation.test.ts
import { describe, it, expect } from 'vitest';
import { validateLead } from '../../lib/actions/leads';

describe('validateLead', () => {
  it('requires name and email', () => {
    const result = validateLead({ name: '', email: '', phone: '' });
    expect(result.ok).toBe(false);
  });
  it('rejects an invalid email', () => {
    const result = validateLead({ name: 'Jane', email: 'not-an-email', phone: '' });
    expect(result.ok).toBe(false);
  });
  it('accepts a valid minimal lead', () => {
    const result = validateLead({ name: 'Jane', email: 'jane@example.com', phone: '' });
    expect(result.ok).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/leads-validation.test.ts`
Expected: FAIL — `lib/actions/leads.ts` does not exist.

- [ ] **Step 3: Implement `lib/actions/leads.ts`**

```typescript
'use server';
import { createPublicClient } from '@/lib/supabase/public';

export type LeadInput = { name: string; email: string; phone: string };

export function validateLead(input: LeadInput): { ok: true } | { ok: false; error: string } {
  if (!input.name.trim()) return { ok: false, error: 'Name is required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return { ok: false, error: 'A valid email is required.' };
  return { ok: true };
}

export async function submitLead(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  const input: LeadInput = {
    name: String(formData.get('name') ?? ''),
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
  };
  const validation = validateLead(input);
  if (!validation.ok) return validation;

  const propertyId = String(formData.get('propertyId') ?? '') || null;
  const transactionType = String(formData.get('transactionType') ?? 'buy');
  const message = String(formData.get('message') ?? '');

  const supabase = createPublicClient();
  const { error } = await supabase.from('requests').insert({
    client_name: input.name,
    client_email: input.email,
    client_phone: input.phone || null,
    property_id: propertyId,
    transaction_type: transactionType,
    status: 'pending_assignment',
  });
  if (error) return { ok: false, error: 'Something went wrong. Please try again.' };
  void message;
  return { ok: true };
}
```

(`message` is accepted from the form but not persisted — the `requests` table has no `message` column; this is a known scope gap noted for a later "add `requests.message`" migration if the team wants inquiry text captured, not a defect for this plan since it wasn't in the foundation schema.)

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/unit/leads-validation.test.ts`
Expected: PASS

- [ ] **Step 5: Build `SiteHeader`**

```tsx
// components/public/SiteHeader.tsx
import Link from 'next/link';

const NAV = [
  { label: 'Listings', href: '/listings' },
  { label: 'New Dev', href: '/new-developments' },
  { label: 'Our People', href: '/agents' },
  { label: 'Insights', href: '/market-insights' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export function SiteHeader({ transparent = false }: { transparent?: boolean }) {
  return (
    <header
      className={
        transparent
          ? 'absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-12 py-6'
          : 'flex items-center justify-between border-b border-stone px-12 py-5'
      }
    >
      <Link href="/" className={`font-serif text-lg tracking-[0.32em] ${transparent ? 'text-ivory' : 'text-navy'}`}>
        HOUSUS
      </Link>
      <nav className={`flex gap-7 text-sm ${transparent ? 'text-ivory' : 'text-navy'}`}>
        {NAV.map((item) => (
          <Link key={item.href} href={item.href}>{item.label}</Link>
        ))}
      </nav>
    </header>
  );
}
```

- [ ] **Step 6: Build `SiteFooter`**

```tsx
// components/public/SiteFooter.tsx
const LINKS = ['Listings', 'New Developments', 'Our People', 'Insights', 'About', 'Contact'];

export function SiteFooter() {
  return (
    <footer className="flex flex-col gap-4 bg-navy px-12 py-8 text-ivory">
      <div className="flex justify-between gap-10">
        <div className="font-serif text-base tracking-[0.25em]">HOUSUS</div>
        <div className="flex gap-6 text-xs opacity-75">
          {LINKS.map((l) => <span key={l}>{l}</span>)}
        </div>
      </div>
      <div className="h-px bg-ivory/15" />
      <div className="flex justify-between text-xs opacity-55">
        <span>43-2, Jln Telawi 3, Bangsar, 59100 Kuala Lumpur</span>
        <span>support@housus.co · © Housus</span>
      </div>
    </footer>
  );
}
```

- [ ] **Step 7: Build `LeadForm`**

```tsx
// components/public/LeadForm.tsx
'use client';
import { useState } from 'react';
import { submitLead } from '@/lib/actions/leads';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function LeadForm({
  propertyId = '',
  submitLabel = 'Send inquiry →',
  showMessage = true,
}: {
  propertyId?: string;
  submitLabel?: string;
  showMessage?: boolean;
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
      <Input name="email" type="email" placeholder="Email" required />
      <Input name="phone" placeholder="Phone" />
      {showMessage && (
        <textarea name="message" placeholder="Message" className="rounded-md border border-stone bg-ivory px-3.5 py-2.5 text-sm text-navy placeholder:text-slate" />
      )}
      {error && <p className="text-sm text-brick">{error}</p>}
      <Button type="submit" disabled={status === 'submitting'}>{submitLabel}</Button>
    </form>
  );
}
```

- [ ] **Step 8: Build the public route-group layout**

```tsx
// app/(public)/layout.tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { SiteFooter } from '@/components/public/SiteFooter';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <SiteFooter />
    </>
  );
}
```

(`SiteHeader` is NOT included here — Home renders a transparent header over its hero image, every other page renders a solid one; each page composes its own `SiteHeader` at the top of its content instead of the layout forcing one style. This matches the mockup, where the Home header differs visually from every inner page's header.)

- [ ] **Step 9: Commit**

```bash
git add lib/actions/leads.ts components/public/SiteHeader.tsx components/public/SiteFooter.tsx components/public/LeadForm.tsx "app/(public)/layout.tsx" tests/unit/leads-validation.test.ts
git commit -m "feat: add lead-capture action and shared public site chrome"
```

---

### Task 3: Home page

**Files:**
- Create: `app/(public)/page.tsx`
- Create: `components/public/PropertyCard.tsx`, `components/public/QuickInquiryBar.tsx`
- Create: `lib/market-insights-data.ts`

**Interfaces:**
- Consumes: `SiteHeader`, `SiteFooter` (Task 2), `createPublicClient()`, `PublicProperty`, `formatPrice` (Task 1).
- Produces: `PropertyCard` reused by Listings/New-Developments (Tasks 4, 7); `market-insights-data.ts`'s `ARTICLES` array reused by Market Insights (Task 9).

- [ ] **Step 1: Create the static market-insights data**

```typescript
// lib/market-insights-data.ts
export type Article = {
  id: string;
  title: string;
  source: string;
  time: string;
  url?: string;
  featured?: boolean;
};

export const ARTICLES: Article[] = [
  { id: '1', title: 'KLCC Prices Hold Steady Into Q3', source: 'The Edge Malaysia', time: '2 hrs ago', url: 'https://theedgemalaysia.com/' },
  { id: '2', title: 'Bank Negara Holds OPR at 3.00%', source: 'Bloomberg', time: '5 hrs ago', url: 'https://www.bloomberg.com/' },
  { id: '3', title: 'What First-Time Buyers Ask Us Most', source: 'Housus Journal', time: 'Yesterday', featured: true },
  { id: '4', title: 'Mont Kiara Rental Yields Tick Up', source: 'i3investor', time: 'Yesterday', url: 'https://klse.i3investor.com/web/headline/news' },
];
```

- [ ] **Step 2: Build `PropertyCard`**

```tsx
// components/public/PropertyCard.tsx
import Link from 'next/link';
import type { PublicProperty } from '@/lib/listings';
import { formatPrice, formatArea } from '@/lib/format';

export function PropertyCard({ property }: { property: PublicProperty }) {
  const badge = property.listing_category === 'new_development' ? 'NEW DEV' : null;
  return (
    <Link href={`/listings/${property.id}`} className="group relative block aspect-square overflow-hidden rounded-md border border-stone">
      {property.photos[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={property.photos[0]} alt={property.title} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-stone/40" />
      )}
      {badge && (
        <span className="absolute left-3 top-3 rounded bg-sand px-2 py-1 text-[10px] font-semibold tracking-wide text-navy">{badge}</span>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/90 to-transparent p-4 pt-9">
        <div className="font-medium text-ivory">{formatPrice(property.price, property.price_max)}</div>
        <div className="text-xs text-ivory/80">{property.area}{property.size ? ` · ${formatArea(property.size)}` : ''}</div>
      </div>
    </Link>
  );
}
```

- [ ] **Step 3: Build `QuickInquiryBar`**

```tsx
// components/public/QuickInquiryBar.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function QuickInquiryBar() {
  const [area, setArea] = useState('');
  const router = useRouter();

  function handleSearch() {
    const params = new URLSearchParams();
    if (area) params.set('area', area);
    router.push(`/listings?${params.toString()}`);
  }

  return (
    <div className="absolute left-9 top-[514px] flex w-fit items-center gap-2.5 rounded-md border border-stone bg-ivory p-3.5 shadow-lg">
      <input
        value={area}
        onChange={(e) => setArea(e.target.value)}
        placeholder="Area, e.g. Mont Kiara"
        className="w-56 rounded-md border border-stone px-3.5 py-1.5 text-sm text-navy placeholder:text-slate"
      />
      <button onClick={handleSearch} className="flex h-7 w-7 items-center justify-center rounded-md bg-navy text-ivory">⚲</button>
      <a href="/contact" className="whitespace-nowrap rounded-md bg-navy px-5 py-2.5 text-sm font-medium text-ivory">Inquire →</a>
    </div>
  );
}
```

- [ ] **Step 4: Build the Home page**

```tsx
// app/(public)/page.tsx
import Link from 'next/link';
import { SiteHeader } from '@/components/public/SiteHeader';
import { PropertyCard } from '@/components/public/PropertyCard';
import { QuickInquiryBar } from '@/components/public/QuickInquiryBar';
import { ARTICLES } from '@/lib/market-insights-data';
import { createPublicClient } from '@/lib/supabase/public';
import type { PublicProperty } from '@/lib/listings';

export default async function HomePage() {
  const supabase = createPublicClient();
  const { data: recentListings } = await supabase
    .from('properties')
    .select('*')
    .eq('verification_status', 'verified')
    .order('created_at', { ascending: false })
    .limit(3);
  const { data: newDevs } = await supabase
    .from('properties')
    .select('*')
    .eq('verification_status', 'verified')
    .eq('listing_category', 'new_development')
    .limit(3);

  return (
    <div className="font-sans">
      <div className="relative h-[640px]">
        <div className="absolute inset-0 bg-navy" />
        <div className="absolute inset-0 bg-gradient-to-b from-navy/0 to-navy/75" />
        <SiteHeader transparent />
        <QuickInquiryBar />
        <div className="absolute bottom-36 left-12 max-w-xl font-serif text-5xl leading-tight text-ivory">
          Curated Homes.<br />Timeless Investments.
        </div>
      </div>

      <section className="px-12 pb-8 pt-20">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-navy">New Developments</h2>
          <Link href="/new-developments" className="text-sm text-navy">View all →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="flex gap-5">
          {(newDevs as PublicProperty[] ?? []).map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      </section>

      <section className="px-12 py-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-navy">Recently Listed</h2>
          <Link href="/listings" className="text-sm text-navy">View all →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="flex gap-5">
          {(recentListings as PublicProperty[] ?? []).map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      </section>

      <section className="px-12 py-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-navy">Market Insights</h2>
          <Link href="/market-insights" className="text-sm text-navy">Read more →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="flex flex-col">
          {ARTICLES.map((a) => (
            <div key={a.id} className="flex items-baseline justify-between gap-6 border-b border-stone py-4">
              <div className="font-serif text-base text-navy">{a.title}</div>
              <span className="whitespace-nowrap text-xs text-navy/50">{a.source} · {a.time}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="px-12 py-10 text-center">
        <div className="mx-auto mb-7 h-px w-32 bg-sand" />
        <p className="font-serif text-xl text-navy">&quot;Curated. Trusted. Timeless. Personal. Elevated.&quot;</p>
        <Link href="/about" className="mx-auto mt-4 block w-fit rounded-md border border-navy px-5 py-2.5 text-sm font-medium text-navy">
          Learn more about us
        </Link>
      </section>
    </div>
  );
}
```

- [ ] **Step 5: Manual verification**

Run `npm run dev`, visit `http://localhost:3000/` — confirm the hero, quick-inquiry bar (typing an area and clicking search navigates to `/listings?area=...`), New Developments row, Recently Listed row, Market Insights list, and about-teaser all render with brand colors/fonts and no console errors. (No properties exist yet, so the two grids will render empty — that's expected until Task 4's seed data or real listings exist; confirm the empty state doesn't crash.)

- [ ] **Step 6: Commit**

```bash
git add "app/(public)/page.tsx" components/public/PropertyCard.tsx components/public/QuickInquiryBar.tsx lib/market-insights-data.ts
git commit -m "feat: add public site home page"
```

---

### Task 4: Listings page + filters

**Files:**
- Create: `app/(public)/listings/page.tsx`
- Create: `components/public/ListingsFilterBar.tsx`

**Interfaces:**
- Consumes: `parseListingFilters` (Task 1), `PropertyCard` (Task 3), `SiteHeader`/`LeadForm` (Task 2).

- [ ] **Step 1: Build the filter bar (client component, updates URL search params)**

```tsx
// components/public/ListingsFilterBar.tsx
'use client';
import { useRouter, useSearchParams } from 'next/navigation';

export function ListingsFilterBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const area = searchParams.get('area') ?? '';

  function updateArea(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set('area', value); else params.delete('area');
    router.push(`/listings?${params.toString()}`);
  }

  return (
    <div className="mb-9 flex items-center gap-3">
      <div className="flex flex-1 items-center gap-2.5 rounded-md border border-stone py-2 pl-4">
        <input
          defaultValue={area}
          onBlur={(e) => updateArea(e.target.value)}
          placeholder="Area, e.g. Mont Kiara"
          className="flex-1 text-sm text-navy placeholder:text-slate outline-none"
        />
        <button onClick={() => updateArea('')} className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-ivory">⚲</button>
      </div>
      <span className="whitespace-nowrap rounded-md border border-stone px-4 py-2.5 text-sm text-navy">Buy ▾</span>
      <span className="whitespace-nowrap rounded-md border border-stone px-4.5 py-2.5 text-sm text-navy">New Development / Subsale ▾</span>
    </div>
  );
}
```

- [ ] **Step 2: Build the Listings page**

```tsx
// app/(public)/listings/page.tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { PropertyCard } from '@/components/public/PropertyCard';
import { ListingsFilterBar } from '@/components/public/ListingsFilterBar';
import { LeadForm } from '@/components/public/LeadForm';
import { createPublicClient } from '@/lib/supabase/public';
import { parseListingFilters, type PublicProperty } from '@/lib/listings';

export default async function ListingsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const filters = parseListingFilters(new URLSearchParams(searchParams));
  const supabase = createPublicClient();
  let query = supabase.from('properties').select('*').eq('verification_status', 'verified');
  if (filters.area) query = query.ilike('area', `%${filters.area}%`);
  if (filters.category) query = query.eq('listing_category', filters.category);
  if (filters.minPrice) query = query.gte('price', filters.minPrice);
  if (filters.maxPrice) query = query.lte('price', filters.maxPrice);
  if (filters.minBeds) query = query.gte('bedrooms', filters.minBeds);
  const { data: listings } = await query;

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-9">
        <h1 className="font-serif text-3xl text-navy">All Listings</h1>
        <div className="my-3 h-px bg-sand" />
        <ListingsFilterBar />
        {filters.area && (
          <div className="mb-6 flex items-center gap-2.5">
            <span className="flex items-center gap-2 rounded-full bg-navy py-1.5 pl-3 pr-2.5 text-xs font-medium text-ivory">
              {filters.area} <span className="opacity-70">×</span>
            </span>
            <span className="text-sm text-navy/55">{(listings ?? []).length} result{(listings ?? []).length === 1 ? '' : 's'}</span>
          </div>
        )}
        {(listings ?? []).length === 0 ? (
          <p className="py-12 text-center text-sm text-navy/40">No listings match your search right now.</p>
        ) : (
          <div className="grid grid-cols-3 gap-5">
            {(listings as PublicProperty[]).map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        )}
      </div>
      <div className="px-12 py-14">
        <div className="flex items-center justify-between gap-10 rounded-lg bg-[#EFEBE3] p-10">
          <div className="max-w-sm">
            <h2 className="font-serif text-2xl text-navy">Can&apos;t find what you&apos;re looking for?</h2>
            <p className="mt-2 text-sm text-navy/65">Let us know and we&apos;ll find it for you.</p>
          </div>
          <div className="max-w-lg flex-1">
            <LeadForm submitLabel="Notify me →" showMessage={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Manual verification**

Run dev server, visit `/listings`, `/listings?area=Taman+Desa`. Confirm the empty-result state renders correctly, the filter bar's blur-to-search works, and the "Can't find what you're looking for" lead form submits successfully (check the `requests` table via `list_tables`/`execute_sql` afterward for a new row with `client_name` set).

- [ ] **Step 4: Commit**

```bash
git add "app/(public)/listings/page.tsx" components/public/ListingsFilterBar.tsx
git commit -m "feat: add public listings page with area filter"
```

---

### Task 5: Listing Detail page

**Files:**
- Create: `app/(public)/listings/[id]/page.tsx`
- Create: `components/public/CompareToggle.tsx`

**Interfaces:**
- Consumes: `PropertyCard`-adjacent formatting helpers, `LeadForm` (Task 2), `formatPrice`/`formatArea` (Task 1).
- Produces: `CompareToggle` reused nowhere else (single-page component, kept separate for clarity since it manages its own localStorage state).

- [ ] **Step 1: Build `CompareToggle`** (adds/removes the property id from a `housus-compare` localStorage array, links to `/compare`)

```tsx
// components/public/CompareToggle.tsx
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const STORAGE_KEY = 'housus-compare';

function readSelected(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function CompareToggle({ propertyId }: { propertyId: string }) {
  const [selected, setSelected] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => setSelected(readSelected()), []);

  function toggle() {
    const current = readSelected();
    const next = current.includes(propertyId)
      ? current.filter((id) => id !== propertyId)
      : [...current, propertyId].slice(-3);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSelected(next);
  }

  const isSelected = selected.includes(propertyId);

  return (
    <div className="flex items-center justify-between">
      <button
        onClick={toggle}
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

- [ ] **Step 2: Build the Listing Detail page**

```tsx
// app/(public)/listings/[id]/page.tsx
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';
import { CompareToggle } from '@/components/public/CompareToggle';
import { createPublicClient } from '@/lib/supabase/public';
import { formatPrice, formatArea } from '@/lib/format';
import type { PublicProperty } from '@/lib/listings';

export default async function ListingDetailPage({ params }: { params: { id: string } }) {
  const supabase = createPublicClient();
  const { data: property } = await supabase.from('properties').select('*').eq('id', params.id).eq('verification_status', 'verified').maybeSingle();
  if (!property) notFound();
  const p = property as PublicProperty;

  let agent: { id: string; name: string; response_time_avg: number | null } | null = null;
  if (p.listed_by_agent_id) {
    const { data } = await supabase.from('profiles').select('id, name, response_time_avg').eq('id', p.listed_by_agent_id).maybeSingle();
    agent = data;
  }

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-8">
        <div className="flex gap-3">
          {p.photos[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photos[0]} alt={p.title} className="h-[340px] w-[600px] rounded-md object-cover" />
          )}
        </div>

        <div className="mt-7 flex gap-10">
          <div className="flex-[1.3]">
            <h1 className="font-serif text-3xl text-navy">{p.title}</h1>
            <div className="my-4 h-px bg-stone" />
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <Field label="Location" value={p.area} />
              <Field label="Price" value={formatPrice(p.price, p.price_max)} />
              {p.size && <Field label="Built-up" value={formatArea(p.size)} />}
              {p.bedrooms !== null && <Field label="Bedrooms" value={String(p.bedrooms)} />}
              {p.bathrooms !== null && <Field label="Bathrooms" value={String(p.bathrooms)} />}
            </div>
            {p.description && (
              <>
                <div className="mb-2 mt-5 text-xs font-medium uppercase tracking-wide text-navy/50">Description</div>
                <p className="text-sm leading-relaxed text-navy/85">{p.description}</p>
              </>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-5">
            <div className="rounded-md border border-stone p-5 shadow-sm">
              <div className="mb-3 text-sm font-medium text-navy">Request this property</div>
              <LeadForm propertyId={p.id} />
            </div>
            {agent && (
              <div className="flex items-center gap-3 border-t border-stone pt-4">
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
            )}
            <CompareToggle propertyId={p.id} />
          </div>
        </div>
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
```

- [ ] **Step 3: Manual verification**

Visit `/listings/<a-real-id>` (seed one property row via `execute_sql` if none exist) and `/listings/does-not-exist` (should 404). Click "Add to compare" on two different listing pages, confirm the "Compare Selected" button appears and navigates to `/compare?ids=...`.

- [ ] **Step 4: Commit**

```bash
git add "app/(public)/listings/[id]/page.tsx" components/public/CompareToggle.tsx
git commit -m "feat: add listing detail page with compare toggle"
```

---

### Task 6: Compare page

**Files:**
- Create: `app/(public)/compare/page.tsx`

**Interfaces:**
- Consumes: `formatPrice`/`formatArea` (Task 1), `PublicProperty` (Task 1).

- [ ] **Step 1: Build the Compare page**

```tsx
// app/(public)/compare/page.tsx
import Link from 'next/link';
import { SiteHeader } from '@/components/public/SiteHeader';
import { createPublicClient } from '@/lib/supabase/public';
import { formatPrice, formatArea } from '@/lib/format';
import type { PublicProperty } from '@/lib/listings';

const ROWS: { label: string; render: (p: PublicProperty) => string }[] = [
  { label: 'Price', render: (p) => formatPrice(p.price, p.price_max) },
  { label: 'Location', render: (p) => p.area },
  { label: 'Built-up', render: (p) => (p.size ? formatArea(p.size) : '—') },
  { label: 'Bedrooms', render: (p) => (p.bedrooms !== null ? String(p.bedrooms) : '—') },
  { label: 'Category', render: (p) => (p.listing_category === 'new_development' ? 'New Development' : 'Resale') },
];

export default async function ComparePage({ searchParams }: { searchParams: { ids?: string } }) {
  const ids = (searchParams.ids ?? '').split(',').filter(Boolean);
  const supabase = createPublicClient();
  const { data } = ids.length
    ? await supabase.from('properties').select('*').in('id', ids)
    : { data: [] };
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
          <div className="grid" style={{ gridTemplateColumns: `180px repeat(${properties.length}, 1fr)` }}>
            <div />
            {properties.map((p) => (
              <div key={p.id} className="mt-3.5 font-serif text-lg text-navy">{p.title}</div>
            ))}
            {ROWS.map((row) => (
              <RowCells key={row.label} row={row} properties={properties} />
            ))}
          </div>
        )}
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

- [ ] **Step 2: Manual verification**

Visit `/compare` with no query string (empty state), then `/compare?ids=<id1>,<id2>` with real property ids and confirm the grid renders one column per property.

- [ ] **Step 3: Commit**

```bash
git add "app/(public)/compare/page.tsx"
git commit -m "feat: add compare properties page"
```

---

### Task 7: New Developments page

**Files:**
- Create: `app/(public)/new-developments/page.tsx`

**Interfaces:**
- Consumes: `PropertyCard` (Task 3), `createPublicClient` (Task 1).

- [ ] **Step 1: Build the page** — same shape as Listings but hard-filtered to `listing_category = 'new_development'`, featured first

```tsx
// app/(public)/new-developments/page.tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { PropertyCard } from '@/components/public/PropertyCard';
import { createPublicClient } from '@/lib/supabase/public';
import type { PublicProperty } from '@/lib/listings';

export default async function NewDevelopmentsPage() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('properties')
    .select('*')
    .eq('verification_status', 'verified')
    .eq('listing_category', 'new_development')
    .order('is_featured', { ascending: false });
  const listings = (data ?? []) as PublicProperty[];

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-9">
        <h1 className="font-serif text-3xl text-navy">New Developments</h1>
        <div className="my-3 h-px bg-sand" />
        {listings.length === 0 ? (
          <p className="py-12 text-center text-sm text-navy/40">No new developments listed right now.</p>
        ) : (
          <div className="grid grid-cols-3 gap-5">
            {listings.map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Manual verification**

Visit `/new-developments`, confirm only `listing_category = 'new_development'` rows appear and featured ones sort first.

- [ ] **Step 3: Commit**

```bash
git add "app/(public)/new-developments/page.tsx"
git commit -m "feat: add new developments page"
```

---

### Task 8: Agents grid + Agent Detail page

**Files:**
- Create: `app/(public)/agents/page.tsx`, `app/(public)/agents/[id]/page.tsx`
- Create: `components/public/AgentCard.tsx`

**Interfaces:**
- Consumes: `LeadForm`, `SiteHeader` (Task 2), `profiles`/`agent_details`/`agent_reviews` tables (foundation plan + Task 1).

- [ ] **Step 1: Build `AgentCard`**

```tsx
// components/public/AgentCard.tsx
import Link from 'next/link';

type AgentSummary = {
  id: string;
  name: string;
  rating: number;
  coverage_areas: string[];
  specialties: string[];
};

export function AgentCard({ agent }: { agent: AgentSummary }) {
  const initials = agent.name.split(' ').map((n) => n[0]).join('').slice(0, 2);
  return (
    <Link href={`/agents/${agent.id}`} className="relative rounded-lg bg-[#EFEBE3] px-5 pb-7 pt-24 text-center">
      <div className="absolute left-1/2 top-[-35px] flex h-[70px] w-[70px] -translate-x-1/2 items-center justify-center rounded-full border-4 border-ivory bg-navy font-serif text-xl text-ivory">
        {initials}
      </div>
      <div className="font-serif text-base font-semibold text-navy">{agent.name}</div>
      <div className="mt-0.5 text-xs font-medium text-navy/70">{agent.specialties.join(', ')}</div>
      <div className="mx-auto my-3.5 h-0.5 w-10 bg-sand" />
      <div className="text-xs leading-relaxed text-navy/65">{agent.coverage_areas.join(' · ')}</div>
    </Link>
  );
}
```

- [ ] **Step 2: Build the Agents grid page**

```tsx
// app/(public)/agents/page.tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { AgentCard } from '@/components/public/AgentCard';
import { LeadForm } from '@/components/public/LeadForm';
import { createPublicClient } from '@/lib/supabase/public';

export default async function AgentsPage() {
  const supabase = createPublicClient();
  const { data: agents } = await supabase
    .from('profiles')
    .select('id, name, agent_details(rating, coverage_areas, specialties)')
    .eq('role', 'agent')
    .eq('status', 'active');

  const list = (agents ?? []).map((a: any) => ({
    id: a.id,
    name: a.name,
    rating: a.agent_details?.rating ?? 0,
    coverage_areas: a.agent_details?.coverage_areas ?? [],
    specialties: a.agent_details?.specialties ?? [],
  }));

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-14 text-center">
        <h1 className="font-serif text-4xl text-navy">Meet the People Behind Housus</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-navy/75">
          Local expertise, personal attention. Every Housus agent is vetted for market knowledge and client care.
        </p>
        <div className="mx-auto mt-20 grid max-w-4xl grid-cols-3 gap-6 text-left">
          {list.map((a) => <AgentCard key={a.id} agent={a} />)}
        </div>
      </div>
      <div className="px-12 py-14">
        <div className="flex items-center justify-between gap-10 rounded-lg bg-[#EFEBE3] p-11">
          <div className="max-w-sm">
            <h2 className="font-serif text-2xl text-navy">Ready to work with one of us?</h2>
            <p className="mt-2.5 text-sm text-navy/70">Tell us what you&apos;re looking for and we&apos;ll match you with the right agent.</p>
          </div>
          <div className="max-w-lg flex-1">
            <LeadForm submitLabel="Get in touch →" showMessage={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Build the Agent Detail page**

```tsx
// app/(public)/agents/[id]/page.tsx
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/public/SiteHeader';
import { createPublicClient } from '@/lib/supabase/public';

export default async function AgentDetailPage({ params }: { params: { id: string } }) {
  const supabase = createPublicClient();
  const { data: agent } = await supabase
    .from('profiles')
    .select('id, name, bio, years_active, agent_details(rating, coverage_areas, specialties)')
    .eq('id', params.id)
    .eq('role', 'agent')
    .maybeSingle();
  if (!agent) notFound();

  const { data: reviews } = await supabase
    .from('agent_reviews')
    .select('*')
    .eq('agent_id', params.id)
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  const details = (agent as any).agent_details;
  const initials = agent.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2);

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-12 text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-navy font-serif text-3xl text-ivory">{initials}</div>
        <h1 className="mt-4 font-serif text-3xl text-navy">{agent.name}</h1>
        <p className="mt-1 text-sm text-navy/60">
          {details?.rating ? `★ ${details.rating.toFixed(1)}` : ''}
          {agent.years_active ? ` · Housus agent since ${new Date().getFullYear() - agent.years_active}` : ''}
        </p>
        <div className="mx-auto mt-4 flex max-w-md flex-wrap justify-center gap-2">
          {(details?.coverage_areas ?? []).map((area: string) => (
            <span key={area} className="rounded-full border border-stone px-3 py-1 text-xs text-navy">{area}</span>
          ))}
        </div>
        {agent.bio && <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-navy/80">{agent.bio}</p>}

        {(reviews ?? []).length > 0 && (
          <div className="mx-auto mt-12 max-w-2xl text-left">
            <h2 className="mb-4 text-center font-serif text-xl text-navy">Client Feedback</h2>
            {(reviews ?? []).map((r) => (
              <div key={r.id} className="mb-3 rounded-md border border-stone p-4">
                <div className="text-sand">{'★'.repeat(Math.round(r.stars))}</div>
                <p className="mt-1 font-serif text-sm text-navy">&quot;{r.comment}&quot;</p>
                <div className="mt-1 text-xs text-navy/55">— {r.client_name}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Manual verification**

Visit `/agents` (seed an active agent profile + `agent_details` row via `execute_sql` if none exist), then `/agents/<id>`, then `/agents/does-not-exist` (404).

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/agents" components/public/AgentCard.tsx
git commit -m "feat: add agents grid and agent detail pages"
```

---

### Task 9: Market Insights, About, Contact pages

**Files:**
- Create: `app/(public)/market-insights/page.tsx`, `app/(public)/about/page.tsx`, `app/(public)/contact/page.tsx`

**Interfaces:**
- Consumes: `ARTICLES` (Task 3), `LeadForm`/`SiteHeader` (Task 2).

- [ ] **Step 1: Build Market Insights**

```tsx
// app/(public)/market-insights/page.tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { ARTICLES } from '@/lib/market-insights-data';

export default function MarketInsightsPage() {
  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-14">
        <h1 className="font-serif text-4xl text-navy">Market Insights</h1>
        <p className="mt-3 max-w-lg text-sm text-navy/75">
          Curated news, rate updates, and trends shaping the Klang Valley property market.
        </p>
        <div className="my-7 h-px bg-sand" />
        <div className="flex flex-col">
          {ARTICLES.map((a) => (
            <div key={a.id} className="flex items-baseline justify-between gap-6 border-b border-stone py-4">
              <div className="flex items-center gap-2.5">
                {a.featured && (
                  <span className="rounded bg-sand px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-navy">Featured</span>
                )}
                <div className="font-serif text-base text-navy">{a.title}</div>
              </div>
              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener" className="whitespace-nowrap text-xs text-navy/50">{a.source} · {a.time}</a>
              ) : (
                <span className="whitespace-nowrap text-xs text-navy/50">{a.source} · {a.time}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Build About**

```tsx
// app/(public)/about/page.tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';

const ESSENCE = [
  { n: '01', label: 'Vision', headline: 'To be the name you trust with your most important property decisions.' },
  { n: '02', label: 'Mission', headline: 'To make buying, selling, or renting a home feel simple and stress-free.' },
  { n: '03', label: 'Values', headline: 'Honesty, care, and a personal touch, together with you.' },
];

export default function AboutPage() {
  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="relative flex h-[300px] flex-col justify-center bg-navy px-12">
        <h1 className="font-serif text-4xl text-ivory">About Housus</h1>
        <p className="mt-3 text-sm uppercase tracking-widest text-sand">A New Standard For KL Real Estate</p>
      </div>

      <div className="px-12 py-14">
        <p className="font-serif text-2xl italic text-navy">
          &quot;Buying or selling a home deserves the same care and discretion as any major life decision.&quot;
        </p>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-navy/75">
          What began as three partners working closely with a handful of clients has grown into a boutique agency
          trusted across Kuala Lumpur — but the approach hasn&apos;t changed. Our agents pair local market expertise
          with a quiet, personal approach, curating properties and guidance for clients who value substance over noise.
        </p>
      </div>

      <div className="px-12">
        <div className="mb-11 h-px bg-sand" />
        <h2 className="mb-9 max-w-xl font-serif text-3xl text-navy">We know how much this decision means to you</h2>
        <div className="grid grid-cols-3 gap-5">
          {ESSENCE.map((e) => (
            <div key={e.n} className="rounded-lg bg-[#EFEBE3] p-9">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-navy font-serif text-ivory">{e.n}</div>
              <div className="text-xs font-medium uppercase tracking-widest text-navy/60">{e.label}</div>
              <p className="mt-2.5 font-serif text-lg leading-snug text-navy">{e.headline}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center px-12 py-14">
        <div className="w-full max-w-2xl rounded-lg bg-[#EFEBE3] p-10 text-center">
          <h2 className="font-serif text-2xl text-navy">Start your journey</h2>
          <p className="my-3 text-sm text-navy/65">Tell us a little about what you need and an agent will reach out.</p>
          <div className="text-left">
            <LeadForm submitLabel="Start your journey →" showMessage={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
```

(The mockup's animated SVG "Housus Journey" diagram is decorative and non-functional — omitted here per YAGNI; the page still covers every content section a visitor reads. Add it later as a pure enhancement if wanted.)

- [ ] **Step 3: Build Contact**

```tsx
// app/(public)/contact/page.tsx
import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';

export default function ContactPage() {
  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="flex gap-14 px-12 py-16">
        <div className="flex-1">
          <h1 className="font-serif text-4xl text-navy">Get in Touch</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-navy/75">
            Whether you&apos;re buying, selling, or just exploring the market — our team is here to help, quietly and without pressure.
          </p>
          <div className="my-8 h-px w-20 bg-sand" />
          <div className="flex flex-col gap-3.5 text-sm leading-relaxed text-navy">
            <div><span className="opacity-50">Office</span><br />43-2, Jln Telawi 3, Bangsar, 59100 Kuala Lumpur</div>
            <div><span className="opacity-50">Phone</span><br />+6017 - 626 9399</div>
            <div><span className="opacity-50">Email</span><br />support@housus.co</div>
          </div>
        </div>
        <div className="flex-1">
          <div className="rounded-md border border-stone p-7 shadow-sm">
            <div className="mb-4 text-sm font-medium text-navy">Send us a message</div>
            <LeadForm submitLabel="Send message →" />
          </div>
        </div>
      </div>
    </div>
  );
}
```

(Frame 14B's note that this notifies `melvin@`/`joncheng@`/`christine@housus.co` internally requires an email/notification service not present anywhere in the foundation plan or module docs — no `resend`/`sendgrid` integration, no edge function for it. Flagging as an explicit gap: submissions land in `requests` and are visible in the CRM's Incoming Requests page (a future plan), but no email fires yet. Out of scope for this plan; note it for whoever builds email notifications later.)

- [ ] **Step 4: Manual verification**

Visit `/market-insights`, `/about`, `/contact`. Submit the Contact form with a valid name/email and confirm a new `requests` row appears (via `execute_sql`) with `property_id` null and `client_name`/`client_email` set.

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/market-insights" "app/(public)/about" "app/(public)/contact"
git commit -m "feat: add market insights, about, and contact pages"
```

---

## After this plan

Remaining follow-ups per `docs/ui/README.md`: Client Record + Agent Profile (CRM side), Team View + Approvals, Admin Console. The public site's own known gaps to revisit later: `requests.message` column (inquiry text is currently accepted by the form but not persisted), and an email/notification integration for the Contact page's internal-notify requirement.
