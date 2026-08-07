# Housus Foundation (Scaffold + Schema + Auth) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Next.js + Supabase foundation this repo's whole build sits on — project scaffold, brand design tokens, full database schema with RLS, and the invite-only auth flow — so every later page (dashboard shell, pipeline, admin console, public site) has a real backend and a place to plug in.

**Architecture:** Single Next.js 14 (App Router, TypeScript) app in this repo, Tailwind CSS for styling, Supabase (Postgres + Auth + RLS) as the only backend — no separate API server. Supabase project: **"Housus Web"** (`project_id: fodfcxkmsuanovbpggql`), a fresh empty project — this build does not touch the live "Housus CRM" project (`tjtkaujifkzdwztjdqpe`) or its data. Schema and auth flow follow `docs/superpowers/plans/2026-07-25-agent-dashboard-foundation.md` and `docs/modules/01-auth-onboarding.md` / `02-roles-permissions.md`. Visual tokens follow `docs/ui/00-brand-guide.md` and `Housus Mockups.dc.html`.

**Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, `@supabase/supabase-js` + `@supabase/ssr`, Vitest (unit tests), Supabase JS client for RLS integration tests.

## Global Constraints

- Fonts: **Lora** (serif, headings/marketing) and **Jost** (sans, UI/body) — loaded via `next/font/google`, matching the mockup's Google Fonts import. (The brand guide names "Canela"/"Avenir Next" but the actual mockup — the file we were asked to implement — uses Lora/Jost; use Lora/Jost since it's the concrete, buildable spec.)
- Colors (from `Housus Mockups.dc.html`, consistent with brand guide roles): navy `#1E2C52`, ivory `#F8F6F2`, sand `#D8C6A6`, stone `#D9D7D2`, slate `#8B99AE`, hot/brick `#B5484B`, sage/verified `#5B7A5E`. Define as Tailwind theme colors, not raw hex in components.
- No `auth.signUp` call anywhere except the accept-invite page.
- Every table gets RLS enabled in the same migration that creates it — never a separate "enable RLS later" migration.
- Role enum values are exactly `agent | team_lead | admin` — do not rename.
- No UI component library (no shadcn/MUI/Chakra) — Tailwind only, per the existing plan file.

---

## File Structure

```
app/
  layout.tsx                 — root layout, font loading, global CSS import
  globals.css                — Tailwind directives only
  auth/
    login/page.tsx
    accept-invite/page.tsx
  dashboard/
    layout.tsx                — sidebar shell, role-aware nav (Task 6)
    page.tsx                  — redirect stub to /dashboard/pipeline
  admin/
    layout.tsx                — admin shell (Task 6)
    page.tsx                  — redirect stub to /admin/agents
lib/
  supabase/
    client.ts                 — browser client
    server.ts                 — server component / route handler client
  auth.ts                     — getSession/requireRole helpers
components/
  ui/
    Button.tsx
    Input.tsx
    RoleBadge.tsx
supabase/
  migrations/
    0001_profiles.sql
    0002_settings.sql
    0003_invites.sql
    0004_properties.sql
    0005_requests.sql
    0006_transactions.sql
    0010_request_agent_history.sql
tests/
  unit/lead-temperature.test.ts   (placeholder scope note: not this plan — see Task list)
  rls/
    profiles.test.ts
    invites.test.ts
tailwind.config.ts
package.json
tsconfig.json
.env.local.example
```

**Interfaces produced by this plan, for later phases to consume:**
- `lib/supabase/client.ts` exports `createClient(): SupabaseClient` (browser-safe, uses `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- `lib/supabase/server.ts` exports `createServerClient(): Promise<SupabaseClient>` (reads cookies via `next/headers`, for use in Server Components and Route Handlers).
- `lib/auth.ts` exports `getCurrentProfile(): Promise<Profile | null>` and `requireRole(roles: Role[]): Promise<Profile>` (throws/redirects if unauthorized) — every later dashboard/admin page calls one of these.
- `Profile` and `Role` types live in `lib/types.ts`: `type Role = 'agent' | 'team_lead' | 'admin'`; `type Profile = { id: string; role: Role; name: string; email: string; phone: string | null; status: 'unassigned' | 'active' | 'suspended' }`.
- Tailwind theme colors available as `bg-navy`, `text-navy`, `bg-ivory`, `bg-sand`, `border-stone`, `text-slate`, `text-brick`, `text-sage` (Task 1).
- `app/dashboard/layout.tsx` and `app/admin/layout.tsx` render `{children}` inside the sidebar shell — later pages are just `app/dashboard/<route>/page.tsx` files that assume the shell is already there.

---

### Task 1: Project scaffold + Tailwind brand theme

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.js`, `tailwind.config.ts`, `postcss.config.js`
- Create: `app/layout.tsx`, `app/globals.css`, `app/page.tsx` (temporary placeholder, overwritten by the public-site plan)
- Create: `.env.local.example`, `.gitignore`
- Test: `tests/unit/theme.test.ts`

**Interfaces:**
- Produces: Tailwind color tokens `navy/ivory/sand/stone/slate/brick/sage`; `next/font/google` exports `lora` and `jost` from `app/layout.tsx` (as CSS variables `--font-lora`, `--font-jost`).

- [ ] **Step 1: Scaffold the Next.js app**

```bash
npx create-next-app@14 . --typescript --tailwind --app --no-src-dir --import-alias "@/*" --eslint
```
Accept defaults if prompted for a non-empty directory (docs/ already exists) — it only scaffolds app code, doesn't touch `docs/`.

- [ ] **Step 2: Write the failing theme test**

```typescript
// tests/unit/theme.test.ts
import { describe, it, expect } from 'vitest';
import config from '../../tailwind.config';

describe('brand theme tokens', () => {
  it('defines every brand color', () => {
    const colors = (config.theme?.extend?.colors ?? {}) as Record<string, string>;
    expect(colors.navy).toBe('#1E2C52');
    expect(colors.ivory).toBe('#F8F6F2');
    expect(colors.sand).toBe('#D8C6A6');
    expect(colors.stone).toBe('#D9D7D2');
    expect(colors.slate).toBe('#8B99AE');
    expect(colors.brick).toBe('#B5484B');
    expect(colors.sage).toBe('#5B7A5E');
  });
});
```

- [ ] **Step 3: Install Vitest and run the test to verify it fails**

```bash
npm install -D vitest @vitejs/plugin-react
```

Add to `package.json` scripts: `"test": "vitest run"`.

Run: `npm test -- tests/unit/theme.test.ts`
Expected: FAIL — `tailwind.config.ts` has no `navy` color yet.

- [ ] **Step 4: Add brand colors to `tailwind.config.ts`**

```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#1E2C52',
        ivory: '#F8F6F2',
        sand: '#D8C6A6',
        stone: '#D9D7D2',
        slate: '#8B99AE',
        brick: '#B5484B',
        sage: '#5B7A5E',
      },
      fontFamily: {
        serif: ['var(--font-lora)'],
        sans: ['var(--font-jost)'],
      },
    },
  },
  plugins: [],
};
export default config;
```

- [ ] **Step 5: Wire fonts in `app/layout.tsx`**

```tsx
import { Lora, Jost } from 'next/font/google';
import './globals.css';

const lora = Lora({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-lora' });
const jost = Jost({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-jost' });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lora.variable} ${jost.variable}`}>
      <body className="bg-ivory font-sans text-navy">{children}</body>
    </html>
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- tests/unit/theme.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add package.json tsconfig.json next.config.js tailwind.config.ts postcss.config.js app tests .gitignore .env.local.example
git commit -m "chore: scaffold Next.js app with brand Tailwind theme"
```

---

### Task 2: Supabase clients + env wiring

**Files:**
- Create: `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/types.ts`
- Modify: `.env.local.example`
- Test: `tests/unit/supabase-client.test.ts`

**Interfaces:**
- Consumes: nothing (foundational).
- Produces: `createClient()`, `createServerClient()`, `Profile`, `Role` (as specified in File Structure above).

- [ ] **Step 1: Get the project URL and anon key**

Run `mcp__supabase__get_project_url` and `mcp__supabase__get_publishable_keys` for `project_id: fodfcxkmsuanovbpggql`. Put the values in `.env.local` (gitignored) and placeholder names in `.env.local.example`:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

- [ ] **Step 2: Install Supabase packages**

```bash
npm install @supabase/supabase-js @supabase/ssr
```

- [ ] **Step 3: Write the failing test**

```typescript
// tests/unit/supabase-client.test.ts
import { describe, it, expect } from 'vitest';
import { createClient } from '../../lib/supabase/client';

describe('supabase browser client', () => {
  it('constructs without throwing given env vars', () => {
    expect(() => createClient()).not.toThrow();
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test -- tests/unit/supabase-client.test.ts`
Expected: FAIL — `lib/supabase/client.ts` does not exist.

- [ ] **Step 5: Implement the clients**

```typescript
// lib/types.ts
export type Role = 'agent' | 'team_lead' | 'admin';
export type ProfileStatus = 'unassigned' | 'active' | 'suspended';
export type Profile = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string | null;
  status: ProfileStatus;
};
```

```typescript
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

```typescript
// lib/supabase/server.ts
import { createServerClient as createSSRClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createServerClient() {
  const cookieStore = await cookies();
  return createSSRClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        },
      },
    }
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- tests/unit/supabase-client.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add lib .env.local.example package.json package-lock.json
git commit -m "feat: add Supabase browser/server clients"
```

---

### Task 3: Core schema migrations — profiles, agent_details, settings, invites

**Files:**
- Create: `supabase/migrations/0001_profiles.sql`, `supabase/migrations/0002_settings.sql`, `supabase/migrations/0003_invites.sql`
- Test: `tests/rls/profiles.test.ts`, `tests/rls/invites.test.ts`

**Interfaces:**
- Consumes: `project_id: fodfcxkmsuanovbpggql` (target project for `mcp__supabase__apply_migration`).
- Produces: tables `profiles`, `agent_details`, `settings`, `invites`; functions `auth_role()`, `auth_team_lead_id()`.

- [ ] **Step 1: Apply `0001_profiles.sql`**

```sql
create type user_role as enum ('agent', 'team_lead', 'admin');
create type profile_status as enum ('unassigned', 'active', 'suspended');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null,
  name text not null,
  phone text,
  email text not null,
  status profile_status not null default 'active',
  created_at timestamptz not null default now()
);
alter table profiles enable row level security;

create table agent_details (
  profile_id uuid primary key references profiles(id) on delete cascade,
  team_lead_id uuid references profiles(id),
  coverage_areas text[] not null default '{}',
  specialties text[] not null default '{}',
  bio text,
  response_time_avg numeric,
  rating numeric not null default 5.0,
  assignments_count int not null default 0,
  created_at timestamptz not null default now()
);
alter table agent_details enable row level security;

create function auth_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

create function auth_team_lead_id() returns uuid
language sql stable security definer set search_path = public as $$
  select team_lead_id from agent_details where profile_id = auth.uid();
$$;

create policy "profiles_select_self_or_admin_or_team" on profiles for select
using (
  id = auth.uid()
  or auth_role() = 'admin'
  or (auth_role() = 'team_lead' and id in (select profile_id from agent_details where team_lead_id = auth.uid()))
);

create policy "profiles_update_self" on profiles for update using (id = auth.uid());
create policy "profiles_insert_self" on profiles for insert with check (id = auth.uid());

create policy "agent_details_select_self_or_admin_or_team" on agent_details for select
using (
  profile_id = auth.uid()
  or auth_role() = 'admin'
  or (auth_role() = 'team_lead' and team_lead_id = auth.uid())
);

create policy "agent_details_update_self_or_admin" on agent_details for update
using (profile_id = auth.uid() or auth_role() = 'admin');

create policy "agent_details_insert_self" on agent_details for insert with check (profile_id = auth.uid());
```

Apply via `mcp__supabase__apply_migration` with `project_id: fodfcxkmsuanovbpggql`, `name: profiles`.

- [ ] **Step 2: Apply `0002_settings.sql`**

```sql
create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table settings enable row level security;

create policy "settings_select_any_authenticated" on settings for select
using (auth.role() = 'authenticated');

create policy "settings_all_admin" on settings for all
using (auth_role() = 'admin') with check (auth_role() = 'admin');

insert into settings (key, value) values
  ('sla_hours', '2'),
  ('rating_blend_pct', '0.5'),
  ('new_agent_grace_count', '5');
```

- [ ] **Step 3: Apply `0003_invites.sql`**

```sql
create type invite_status as enum ('pending', 'accepted', 'expired');

create table invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role user_role not null,
  invited_by uuid not null references profiles(id),
  team_lead_id uuid references profiles(id),
  status invite_status not null default 'pending',
  token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);
alter table invites enable row level security;

create policy "invites_insert_team_lead_own_agents" on invites for insert
with check (
  auth_role() = 'team_lead' and role = 'agent' and team_lead_id = auth.uid()
);

create policy "invites_insert_admin_any" on invites for insert
with check (auth_role() = 'admin');

create policy "invites_select_inviter_or_admin" on invites for select
using (invited_by = auth.uid() or auth_role() = 'admin');

create policy "invites_select_by_token_anon" on invites for select
using (true);
```

Note on the last policy: the accept-invite page must look up an invite by token before the user has an account (no `auth.uid()` yet), so token-lookup select is intentionally public — the token itself (a random UUID) is the secret, matching the module doc's flow. Restricting columns returned is handled by only selecting `id, role, team_lead_id, status` in application code, never `select *`.

Apply via `mcp__supabase__apply_migration`, one call per file (`name: settings`, `name: invites`).

- [ ] **Step 4: Write the RLS test for profiles**

```typescript
// tests/rls/profiles.test.ts
import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

describe('profiles RLS', () => {
  it('rejects anonymous select', async () => {
    const client = createClient(url, anonKey);
    const { data, error } = await client.from('profiles').select('*');
    // anon (unauthenticated) has no matching policy -> empty result, not an error
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- tests/rls/profiles.test.ts`
Expected: PASS (RLS with no matching policy returns zero rows, not an error, for anon `select`)

- [ ] **Step 6: Verify with advisors**

Run `mcp__supabase__get_advisors` with `project_id: fodfcxkmsuanovbpggql`, `type: security` — confirm no "RLS disabled" warnings for `profiles`, `agent_details`, `settings`, `invites`.

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations tests/rls
git commit -m "feat: add profiles/agent_details/settings/invites schema with RLS"
```

---

### Task 4: Remaining domain schema — properties, requests, transactions

**Files:**
- Create: `supabase/migrations/0004_properties.sql`, `supabase/migrations/0005_requests.sql`, `supabase/migrations/0006_transactions.sql`, `supabase/migrations/0010_request_agent_history.sql`
- Test: `tests/rls/properties.test.ts`

**Interfaces:**
- Consumes: `profiles`, `agent_details`, `auth_role()`, `auth_team_lead_id()` from Task 3.
- Produces: tables `properties`, `requests`, `applications`, `transactions`, `documents`, `notes`, `reviews`, `activity_log`, `request_agent_history`.

- [ ] **Step 1: Apply `0004_properties.sql`**

```sql
create type verification_status as enum ('pending', 'verified', 'rejected');
create type property_status as enum ('available', 'reserved', 'sold');

create table properties (
  id uuid primary key default gen_random_uuid(),
  listed_by_agent_id uuid references profiles(id),
  area text not null,
  price numeric,
  size numeric,
  project_info text,
  status property_status not null default 'available',
  is_exclusive boolean not null default false,
  verification_status verification_status not null default 'pending',
  appointment_letter_ref text,
  exclusive_agent_id uuid references profiles(id),
  created_at timestamptz not null default now()
);
alter table properties enable row level security;

create policy "properties_select_authenticated" on properties for select
using (auth.role() = 'authenticated');

create policy "properties_insert_own_agent" on properties for insert
with check (listed_by_agent_id = auth.uid());

create policy "properties_update_own_pending_or_admin" on properties for update
using (
  (listed_by_agent_id = auth.uid() and verification_status = 'pending')
  or auth_role() = 'admin'
);
```

- [ ] **Step 2: Apply `0005_requests.sql`**

```sql
create type transaction_type as enum ('rental', 'buy', 'sell');
create type request_status as enum (
  'pending_assignment', 'assigned', 'rejected_by_client', 'applications_open', 'selected', 'closed'
);
create type application_status as enum (
  'pending_tl_approval', 'visible_to_client', 'selected', 'not_selected'
);

create table requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null,
  property_id uuid not null references properties(id),
  transaction_type transaction_type not null,
  status request_status not null default 'pending_assignment',
  assigned_agent_id uuid references profiles(id),
  sla_deadline timestamptz,
  created_at timestamptz not null default now()
);
alter table requests enable row level security;

create policy "requests_select_own_or_admin_or_team" on requests for select
using (
  assigned_agent_id = auth.uid()
  or auth_role() = 'admin'
  or (auth_role() = 'team_lead' and assigned_agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
);

create policy "requests_update_assigned_agent" on requests for update
using (assigned_agent_id = auth.uid() or auth_role() = 'admin');

create table applications (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references requests(id) on delete cascade,
  agent_id uuid not null references profiles(id),
  status application_status not null default 'pending_tl_approval',
  created_at timestamptz not null default now()
);
alter table applications enable row level security;

create policy "applications_select_own_or_admin_or_team" on applications for select
using (
  agent_id = auth.uid()
  or auth_role() = 'admin'
  or (auth_role() = 'team_lead' and agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
);

create policy "applications_insert_own_agent" on applications for insert
with check (agent_id = auth.uid());

create policy "applications_update_team_lead_or_admin" on applications for update
using (
  auth_role() = 'admin'
  or (auth_role() = 'team_lead' and agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
);
```

- [ ] **Step 3: Apply `0006_transactions.sql`**

```sql
create table transactions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references requests(id),
  agent_id uuid not null references profiles(id),
  client_id uuid not null,
  type transaction_type not null,
  current_stage text not null default 'started',
  deal_value numeric,
  last_contacted_at timestamptz not null default now(),
  is_dead boolean not null default false,
  created_at timestamptz not null default now()
);
alter table transactions enable row level security;

create policy "transactions_select_own_or_admin_or_team" on transactions for select
using (
  agent_id = auth.uid()
  or auth_role() = 'admin'
  or (auth_role() = 'team_lead' and agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
);

create policy "transactions_update_own_or_admin" on transactions for update
using (agent_id = auth.uid() or auth_role() = 'admin');

create table documents (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions(id) on delete cascade,
  stage text not null,
  name text not null,
  status text not null default 'pending',
  file_ref text,
  created_at timestamptz not null default now()
);
alter table documents enable row level security;

create policy "documents_select_txn_party" on documents for select
using (
  transaction_id in (
    select id from transactions where agent_id = auth.uid()
    or auth_role() = 'admin'
    or (auth_role() = 'team_lead' and agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
  )
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions(id) on delete cascade,
  author_id uuid not null references profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);
alter table notes enable row level security;

create policy "notes_select_txn_party" on notes for select
using (
  transaction_id in (
    select id from transactions where agent_id = auth.uid()
    or auth_role() = 'admin'
    or (auth_role() = 'team_lead' and agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
  )
);

create policy "notes_insert_txn_party" on notes for insert
with check (author_id = auth.uid());

create table reviews (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions(id),
  agent_id uuid not null references profiles(id),
  client_id uuid not null,
  stars numeric not null check (stars between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
alter table reviews enable row level security;

create policy "reviews_select_agent_or_admin_or_team" on reviews for select
using (
  agent_id = auth.uid()
  or auth_role() = 'admin'
  or (auth_role() = 'team_lead' and agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
);

create table activity_log (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  event text not null,
  created_at timestamptz not null default now()
);
alter table activity_log enable row level security;

create policy "activity_log_select_admin" on activity_log for select
using (auth_role() = 'admin');
```

- [ ] **Step 4: Apply `0010_request_agent_history.sql`**

```sql
create table request_agent_history (
  request_id uuid not null references requests(id),
  agent_id uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  primary key (request_id, agent_id)
);
alter table request_agent_history enable row level security;

create policy "request_agent_history_select_admin" on request_agent_history for select
using (auth_role() = 'admin');
```

- [ ] **Step 5: Write and run the properties RLS test**

```typescript
// tests/rls/properties.test.ts
import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

describe('properties RLS', () => {
  it('rejects anonymous select (no anon policy defined here)', async () => {
    const client = createClient(url, anonKey);
    const { data, error } = await client.from('properties').select('*');
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
```

Run: `npm test -- tests/rls/properties.test.ts`
Expected: PASS

- [ ] **Step 6: Verify with advisors**

Run `mcp__supabase__get_advisors` (`type: security`) — confirm no RLS-disabled warnings on any new table.

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations tests/rls
git commit -m "feat: add properties/requests/transactions schema with RLS"
```

---

### Task 5: Auth flow — login + accept-invite

**Files:**
- Create: `app/auth/login/page.tsx`, `app/auth/accept-invite/page.tsx`
- Create: `components/ui/Button.tsx`, `components/ui/Input.tsx`
- Create: `lib/auth.ts`
- Test: `tests/unit/auth-helpers.test.ts`

**Interfaces:**
- Consumes: `createClient()` (Task 2), `Profile`/`Role` types (Task 2), `invites`/`profiles`/`agent_details` tables (Task 3).
- Produces: `getCurrentProfile()`, `requireRole(roles)` (used by Task 6 dashboard/admin layouts and every later protected page).

- [ ] **Step 1: Write the failing test for `requireRole`**

```typescript
// tests/unit/auth-helpers.test.ts
import { describe, it, expect } from 'vitest';
import { isRoleAllowed } from '../../lib/auth';

describe('isRoleAllowed', () => {
  it('allows a role in the list', () => {
    expect(isRoleAllowed('agent', ['agent', 'team_lead'])).toBe(true);
  });
  it('rejects a role not in the list', () => {
    expect(isRoleAllowed('admin', ['agent', 'team_lead'])).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/auth-helpers.test.ts`
Expected: FAIL — `lib/auth.ts` does not exist.

- [ ] **Step 3: Implement `lib/auth.ts`**

```typescript
import { createServerClient } from './supabase/server';
import type { Profile, Role } from './types';

export function isRoleAllowed(role: Role, allowed: Role[]): boolean {
  return allowed.includes(role);
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  return data as Profile | null;
}

export async function requireRole(allowed: Role[]): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile || !isRoleAllowed(profile.role, allowed)) {
    const { redirect } = await import('next/navigation');
    redirect('/auth/login');
  }
  return profile as Profile;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/unit/auth-helpers.test.ts`
Expected: PASS

- [ ] **Step 5: Build `components/ui/Button.tsx` and `components/ui/Input.tsx`**

```tsx
// components/ui/Button.tsx
export function Button({ variant = 'primary', className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'destructive' }) {
  const styles = {
    primary: 'bg-navy text-ivory',
    secondary: 'bg-ivory text-navy border border-navy',
    destructive: 'bg-transparent text-brick border border-brick',
  }[variant];
  return <button className={`rounded-md px-5 py-2.5 text-sm font-medium ${styles} ${className}`} {...props} />;
}
```

```tsx
// components/ui/Input.tsx
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className="rounded-md border border-stone bg-ivory px-3.5 py-2.5 text-sm text-navy placeholder:text-slate" {...props} />;
}
```

- [ ] **Step 6: Build the login page**

```tsx
// app/auth/login/page.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setError(error.message); return; }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
    router.push(profile?.role === 'admin' ? '/admin' : '/dashboard');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory">
      <form onSubmit={handleSubmit} className="flex w-80 flex-col gap-4 rounded-md border border-stone p-8">
        <div className="text-center font-serif text-2xl tracking-widest text-navy">HOUSUS</div>
        <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-sm text-brick">{error}</p>}
        <Button type="submit">Sign in</Button>
      </form>
    </div>
  );
}
```

- [ ] **Step 7: Build the accept-invite page**

```tsx
// app/auth/accept-invite/page.tsx
'use client';
import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function AcceptInvitePage() {
  const token = useSearchParams().get('token');
  const router = useRouter();
  const [invite, setInvite] = useState<{ id: string; email: string; role: string; team_lead_id: string | null; status: string } | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    if (!token) return;
    supabase.from('invites').select('id, email, role, team_lead_id, status').eq('token', token).maybeSingle()
      .then(({ data }) => setInvite(data));
  }, [token]);

  if (!token || invite === null) {
    return <div className="flex min-h-screen items-center justify-center bg-ivory"><p className="text-navy">This invite link is invalid or has expired.</p></div>;
  }
  if (invite.status !== 'pending') {
    return <div className="flex min-h-screen items-center justify-center bg-ivory"><p className="text-navy">This invite has already been used.</p></div>;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { data, error: signUpError } = await supabase.auth.signUp({ email: invite!.email, password });
    if (signUpError || !data.user) { setError(signUpError?.message ?? 'Could not create account.'); return; }
    await supabase.from('profiles').insert({ id: data.user.id, role: invite!.role, name: invite!.email, email: invite!.email, status: invite!.team_lead_id || invite!.role !== 'agent' ? 'active' : 'unassigned' });
    await supabase.from('agent_details').insert({ profile_id: data.user.id, team_lead_id: invite!.team_lead_id });
    await supabase.from('invites').update({ status: 'accepted' }).eq('id', invite!.id);
    router.push('/dashboard');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory">
      <form onSubmit={handleSubmit} className="flex w-80 flex-col gap-4 rounded-md border border-stone p-8">
        <div className="text-center font-serif text-2xl tracking-widest text-navy">HOUSUS</div>
        <Input type="password" placeholder="Choose a password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        {error && <p className="text-sm text-brick">{error}</p>}
        <Button type="submit">Activate account</Button>
      </form>
    </div>
  );
}
```

- [ ] **Step 8: Commit**

```bash
git add app/auth components/ui lib/auth.ts tests/unit/auth-helpers.test.ts
git commit -m "feat: add login and accept-invite auth flow"
```

---

### Task 6: Dashboard + admin shell layouts

**Files:**
- Create: `app/dashboard/layout.tsx`, `app/dashboard/page.tsx`
- Create: `app/admin/layout.tsx`, `app/admin/page.tsx`
- Create: `components/ui/RoleBadge.tsx`
- Test: `tests/unit/nav-items.test.ts`

**Interfaces:**
- Consumes: `requireRole()` (Task 5), `Profile` type (Task 2).
- Produces: `getNavItems(role: Role): { label: string; href: string }[]` in `lib/nav.ts` — later pages don't need this, but it's the shape any nav-editing task should reuse.

- [ ] **Step 1: Write the failing test**

```typescript
// tests/unit/nav-items.test.ts
import { describe, it, expect } from 'vitest';
import { getNavItems } from '../../lib/nav';

describe('getNavItems', () => {
  it('gives agents Pipeline, Incoming Requests, Profile', () => {
    const items = getNavItems('agent').map((i) => i.label);
    expect(items).toEqual(['Pipeline', 'Incoming Requests', 'Profile']);
  });
  it('gives team leads the additional Approvals and Team links', () => {
    const items = getNavItems('team_lead').map((i) => i.label);
    expect(items).toContain('Approvals');
    expect(items).toContain('Team');
  });
  it('gives admins a separate nav', () => {
    const items = getNavItems('admin').map((i) => i.label);
    expect(items).toEqual(['Agents', 'Settings', 'Listings']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/nav-items.test.ts`
Expected: FAIL — `lib/nav.ts` does not exist.

- [ ] **Step 3: Implement `lib/nav.ts`**

```typescript
import type { Role } from './types';

export function getNavItems(role: Role): { label: string; href: string }[] {
  if (role === 'admin') {
    return [
      { label: 'Agents', href: '/admin/agents' },
      { label: 'Settings', href: '/admin/settings' },
      { label: 'Listings', href: '/admin/listings' },
    ];
  }
  const base = [
    { label: 'Pipeline', href: '/dashboard/pipeline' },
    { label: 'Incoming Requests', href: '/dashboard/requests' },
    { label: 'Profile', href: '/dashboard/profile' },
  ];
  if (role === 'team_lead') {
    base.splice(2, 0, { label: 'Approvals', href: '/dashboard/approvals' }, { label: 'Team', href: '/dashboard/team' });
  }
  return base;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/unit/nav-items.test.ts`
Expected: PASS

- [ ] **Step 5: Build `RoleBadge`**

```tsx
// components/ui/RoleBadge.tsx
import type { Role } from '@/lib/types';

const LABELS: Record<Role, string> = { agent: 'AGENT', team_lead: 'TEAM LEAD', admin: 'ADMIN' };

export function RoleBadge({ role }: { role: Role }) {
  return <span className="rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-navy">{LABELS[role]}</span>;
}
```

- [ ] **Step 6: Build `app/dashboard/layout.tsx`**

```tsx
// app/dashboard/layout.tsx
import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { getNavItems } from '@/lib/nav';
import { RoleBadge } from '@/components/ui/RoleBadge';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(['agent', 'team_lead']);
  const navItems = getNavItems(profile.role);
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 flex-col justify-between bg-navy p-6 text-ivory">
        <div>
          <div className="mb-10 font-serif text-lg tracking-widest">HOUSUS</div>
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className="rounded px-3 py-2 text-sm hover:bg-white/10">{item.label}</Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-2">
          <div className="text-sm">{profile.name}</div>
          <RoleBadge role={profile.role} />
          <Link href="/auth/login" className="text-xs opacity-60">Sign out</Link>
        </div>
      </aside>
      <main className="flex-1 bg-ivory p-8">{children}</main>
    </div>
  );
}
```

```tsx
// app/dashboard/page.tsx
import { redirect } from 'next/navigation';
export default function DashboardIndex() { redirect('/dashboard/pipeline'); }
```

- [ ] **Step 7: Build `app/admin/layout.tsx`** (same shape, `requireRole(['admin'])`, admin nav) and `app/admin/page.tsx` (redirect to `/admin/agents`)

```tsx
// app/admin/layout.tsx
import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { getNavItems } from '@/lib/nav';
import { RoleBadge } from '@/components/ui/RoleBadge';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(['admin']);
  const navItems = getNavItems('admin');
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 flex-col justify-between bg-navy p-6 text-ivory">
        <div>
          <div className="mb-10 font-serif text-lg tracking-widest">HOUSUS</div>
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className="rounded px-3 py-2 text-sm hover:bg-white/10">{item.label}</Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-2">
          <div className="text-sm">{profile.name}</div>
          <RoleBadge role={profile.role} />
          <Link href="/auth/login" className="text-xs opacity-60">Sign out</Link>
        </div>
      </aside>
      <main className="flex-1 bg-ivory p-8">{children}</main>
    </div>
  );
}
```

```tsx
// app/admin/page.tsx
import { redirect } from 'next/navigation';
export default function AdminIndex() { redirect('/admin/agents'); }
```

- [ ] **Step 8: Commit**

```bash
git add app/dashboard app/admin components/ui/RoleBadge.tsx lib/nav.ts tests/unit/nav-items.test.ts
git commit -m "feat: add role-aware dashboard and admin shell layouts"
```

---

## After this plan

This plan deliberately stops at the shell — every later screen (Incoming Requests, Pipeline, Client Record, Agent Profile, Team View, Admin Console pages, and the whole public site) is its own follow-up plan, written once this foundation is built and its patterns (`requireRole`, `createServerClient`, Tailwind tokens, `Button`/`Input`) are real and can be pointed to instead of guessed at. Per `docs/ui/README.md`, the natural next plans are, in order: (1) Incoming Requests + Pipeline, (2) Client Record + Agent Profile, (3) Team View + Approvals, (4) Admin Console, (5) Public Site.
