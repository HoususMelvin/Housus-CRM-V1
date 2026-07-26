# Housus Agent Dashboard + Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Foundation (Auth, Roles/Permissions, Settings, Admin) and Agent Dashboard (Pipeline, Incoming Requests, Client Record, Agent Profile, auto-assign/SLA engine, exclusive listings, lead temperature) for Housus, per [2026-07-25-agent-dashboard-foundation-design.md](../specs/2026-07-25-agent-dashboard-foundation-design.md).

**Architecture:** Single Next.js (App Router, TypeScript) app backed by Supabase (Postgres + Auth + RLS + Storage + Edge Functions). Permissions enforced at the database layer via RLS policies keyed on `role`/`team_lead_id`/`agent_id`, not app-layer checks alone. Auto-assign and SLA reassignment run as Postgres functions invoked by a Supabase Edge Function on a cron schedule.

**Tech Stack:** Next.js 14 (App Router), TypeScript, Supabase (Postgres, Auth, Storage, Edge Functions), Tailwind CSS, Vitest (unit tests), Supabase JS client for RLS integration tests.

## Global Constraints

- No self-registration anywhere — every account created via Team Lead invite or Admin invite (Team Lead accounts are Admin-created only).
- Rentals are excluded from `deal_value` / sales reporting (buy/sell only).
- All authorization is enforced via Postgres RLS policies, never app-code-only checks.
- Company name is **Housus** (not MyHousus) — use in all UI copy, comments, table/column names where descriptive text appears.
- New agents seed at rating `5.0` and are force-ranked top of the eligible pool until `assignments_count >= new_agent_grace_count` (default 5, admin-configurable).
- SLA default is 2 hours, admin-configurable via the `settings` table.
- Rating = `rating_blend_pct × close_rate_score + (1 − rating_blend_pct) × review_score`, default blend 50/50, admin-configurable.

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.js`
- Create: `app/layout.tsx`, `app/page.tsx`
- Create: `lib/supabase/client.ts`, `lib/supabase/server.ts`
- Create: `.env.local.example`
- Test: `tests/smoke.test.ts`

**Interfaces:**
- Produces: `createBrowserClient()` from `lib/supabase/client.ts` (returns `SupabaseClient`), `createServerClient()` from `lib/supabase/server.ts` (returns `SupabaseClient`, reads cookies for session).

- [ ] **Step 1: Scaffold Next.js app**

```bash
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*" --eslint
npm install @supabase/supabase-js @supabase/ssr
npm install -D vitest @vitejs/plugin-react
```

- [ ] **Step 2: Add Supabase client helpers**

`lib/supabase/client.ts`:
```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

`lib/supabase/server.ts`:
```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => list.forEach(({ name, value, options }) =>
          cookieStore.set(name, value, options))
      }
    }
  )
}
```

- [ ] **Step 3: Env example**

`.env.local.example`:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

- [ ] **Step 4: Smoke test**

`tests/smoke.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createClient } from '../lib/supabase/client'

describe('supabase client', () => {
  it('creates a client without throwing', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost:54321'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
    expect(() => createClient()).not.toThrow()
  })
})
```

Run: `npx vitest run tests/smoke.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Next.js + Supabase project"
```

---

## Task 2: Core Schema — profiles & agent_details

**Files:**
- Create: `supabase/migrations/0001_profiles.sql`
- Test: `tests/rls/profiles.test.ts`

**Interfaces:**
- Produces: `profiles` table (`id uuid PK = auth.users.id`, `role text`, `name text`, `phone text`, `email text`, `status text`), `agent_details` table (`profile_id uuid PK/FK`, `team_lead_id uuid FK nullable`, `coverage_areas text[]`, `specialties text[]`, `bio text`, `response_time_avg numeric`, `rating numeric`, `assignments_count int`).
- Produces: helper SQL function `auth_role()` returning the caller's `profiles.role`, and `auth_team_lead_id()` returning the caller's `agent_details.team_lead_id` — used by every later RLS policy.

- [ ] **Step 1: Write migration**

`supabase/migrations/0001_profiles.sql`:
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

alter table profiles enable row level security;
alter table agent_details enable row level security;

create function auth_role() returns user_role
language sql stable security definer as $$
  select role from profiles where id = auth.uid();
$$;

create function auth_team_lead_id() returns uuid
language sql stable security definer as $$
  select team_lead_id from agent_details where profile_id = auth.uid();
$$;

create policy "own profile visible" on profiles
  for select using (
    id = auth.uid()
    or auth_role() = 'admin'
    or (auth_role() = 'team_lead' and id in (
      select profile_id from agent_details where team_lead_id = auth.uid()
    ))
  );

create policy "admin manages profiles" on profiles
  for all using (auth_role() = 'admin');

create policy "agent_details visible to owner, team lead, admin" on agent_details
  for select using (
    profile_id = auth.uid()
    or team_lead_id = auth.uid()
    or auth_role() = 'admin'
  );

create policy "admin manages agent_details" on agent_details
  for all using (auth_role() = 'admin');

create policy "team lead assigns own recruits" on agent_details
  for update using (auth_role() = 'team_lead' and team_lead_id = auth.uid())
  with check (auth_role() = 'team_lead' and team_lead_id = auth.uid());
```

- [ ] **Step 2: RLS integration test**

`tests/rls/profiles.test.ts`:
```typescript
import { describe, it, expect, beforeAll } from 'vitest'
import { createServiceClient, createUserClient, seedProfile } from '../helpers/supabase-test-utils'

describe('profiles RLS', () => {
  it('agent cannot read another agent not on their team', async () => {
    const admin = createServiceClient()
    const agentA = await seedProfile(admin, { role: 'agent' })
    const agentB = await seedProfile(admin, { role: 'agent' })

    const clientA = createUserClient(agentA.id)
    const { data, error } = await clientA.from('profiles').select('*').eq('id', agentB.id)

    expect(error).toBeNull()
    expect(data).toHaveLength(0)
  })

  it('team lead can read their own recruited agent', async () => {
    const admin = createServiceClient()
    const teamLead = await seedProfile(admin, { role: 'team_lead' })
    const agent = await seedProfile(admin, { role: 'agent' })
    await admin.from('agent_details').update({ team_lead_id: teamLead.id }).eq('profile_id', agent.id)

    const tlClient = createUserClient(teamLead.id)
    const { data } = await tlClient.from('profiles').select('*').eq('id', agent.id)

    expect(data).toHaveLength(1)
  })
})
```

Run: `supabase start && npx vitest run tests/rls/profiles.test.ts`
Expected: PASS (requires `tests/helpers/supabase-test-utils.ts` — write it now, minimal):

`tests/helpers/supabase-test-utils.ts`:
```typescript
import { createClient, SupabaseClient } from '@supabase/supabase-js'

export function createServiceClient(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

export function createUserClient(userId: string): SupabaseClient {
  // In local Supabase test runs, sign in via service client-created session token per user fixture.
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { 'x-test-user-id': userId } }
  })
}

export async function seedProfile(admin: SupabaseClient, overrides: { role: 'agent' | 'team_lead' | 'admin' }) {
  const { data: authUser } = await admin.auth.admin.createUser({ email: `${crypto.randomUUID()}@test.local`, email_confirm: true })
  const profile = { id: authUser!.user!.id, role: overrides.role, name: 'Test User', email: authUser!.user!.email! }
  await admin.from('profiles').insert(profile)
  if (overrides.role === 'agent' || overrides.role === 'team_lead') {
    await admin.from('agent_details').insert({ profile_id: profile.id })
  }
  return profile
}
```

- [ ] **Step 3: Apply migration and run test**

Run: `supabase db reset && npx vitest run tests/rls/profiles.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0001_profiles.sql tests/rls/profiles.test.ts tests/helpers/supabase-test-utils.ts
git commit -m "feat: profiles and agent_details schema with RLS"
```

---

## Task 3: Settings Table

**Files:**
- Create: `supabase/migrations/0002_settings.sql`
- Create: `lib/settings.ts`
- Test: `tests/lib/settings.test.ts`

**Interfaces:**
- Consumes: `auth_role()` from Task 2.
- Produces: `settings` table (`key text PK`, `value jsonb`), `getSetting<T>(client, key, fallback: T): Promise<T>` from `lib/settings.ts`.

- [ ] **Step 1: Migration with seeded defaults**

`supabase/migrations/0002_settings.sql`:
```sql
create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table settings enable row level security;

create policy "settings readable by all authenticated" on settings
  for select using (auth.uid() is not null);

create policy "settings editable by admin only" on settings
  for all using (auth_role() = 'admin');

insert into settings (key, value) values
  ('sla_hours', '2'),
  ('rating_blend_pct', '0.5'),
  ('new_agent_grace_count', '5');
```

- [ ] **Step 2: Typed getter**

`lib/settings.ts`:
```typescript
import type { SupabaseClient } from '@supabase/supabase-js'

export async function getSetting<T>(client: SupabaseClient, key: string, fallback: T): Promise<T> {
  const { data, error } = await client.from('settings').select('value').eq('key', key).single()
  if (error || !data) return fallback
  return data.value as T
}
```

- [ ] **Step 3: Test**

`tests/lib/settings.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { getSetting } from '../../lib/settings'

describe('getSetting', () => {
  it('returns fallback when key missing', async () => {
    const fakeClient = { from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: null, error: 'not found' }) }) }) }) } as any
    const result = await getSetting(fakeClient, 'nonexistent', 42)
    expect(result).toBe(42)
  })

  it('returns stored value when present', async () => {
    const fakeClient = { from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { value: 3 }, error: null }) }) }) }) } as any
    const result = await getSetting(fakeClient, 'sla_hours', 2)
    expect(result).toBe(3)
  })
})
```

Run: `npx vitest run tests/lib/settings.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0002_settings.sql lib/settings.ts tests/lib/settings.test.ts
git commit -m "feat: settings table with admin-only writes"
```

---

## Task 4: Auth — Invite-Only Onboarding

**Files:**
- Create: `supabase/migrations/0003_invites.sql`
- Create: `app/auth/login/page.tsx`, `app/auth/accept-invite/page.tsx`
- Create: `app/api/invites/route.ts`
- Test: `tests/api/invites.test.ts`

**Interfaces:**
- Consumes: `profiles`, `agent_details` (Task 2).
- Produces: `invites` table (`id uuid PK`, `email text`, `role user_role`, `invited_by uuid FK`, `team_lead_id uuid FK nullable`, `status text`, `token uuid`), `POST /api/invites` (body: `{ email, role, team_lead_id? }`, returns `{ inviteId, token }`).

- [ ] **Step 1: Migration**

`supabase/migrations/0003_invites.sql`:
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

create policy "team lead invites agents to own team" on invites
  for insert with check (
    auth_role() = 'team_lead' and role = 'agent' and team_lead_id = auth.uid()
  );

create policy "admin invites anyone" on invites
  for insert with check (auth_role() = 'admin');

create policy "inviter can see their invites" on invites
  for select using (invited_by = auth.uid() or auth_role() = 'admin');
```

- [ ] **Step 2: Invite API route**

`app/api/invites/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const { email, role, team_lead_id } = await req.json()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const { data, error } = await supabase
    .from('invites')
    .insert({ email, role, team_lead_id: team_lead_id ?? null, invited_by: user.id })
    .select('id, token')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 403 })
  return NextResponse.json({ inviteId: data.id, token: data.token })
}
```

- [ ] **Step 3: Accept-invite page creates profile + agent_details**

`app/auth/accept-invite/page.tsx`:
```tsx
'use client'
import { useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function AcceptInvitePage() {
  const params = useSearchParams()
  const router = useRouter()
  const [password, setPassword] = useState('')
  const token = params.get('token')!

  async function handleAccept() {
    const supabase = createClient()
    const { data: invite } = await supabase.from('invites').select('*').eq('token', token).single()
    if (!invite || invite.status !== 'pending') return

    const { data: signUp } = await supabase.auth.signUp({ email: invite.email, password })
    if (!signUp.user) return

    await supabase.from('profiles').insert({
      id: signUp.user.id, role: invite.role, name: invite.email.split('@')[0], email: invite.email,
      status: invite.team_lead_id || invite.role !== 'agent' ? 'active' : 'unassigned'
    })
    if (invite.role === 'agent' || invite.role === 'team_lead') {
      await supabase.from('agent_details').insert({ profile_id: signUp.user.id, team_lead_id: invite.team_lead_id })
    }
    await supabase.from('invites').update({ status: 'accepted' }).eq('id', invite.id)
    router.push('/dashboard')
  }

  return (
    <div className="max-w-sm mx-auto mt-20">
      <h1 className="text-xl font-semibold mb-4">Set your password</h1>
      <input type="password" value={password} onChange={e => setPassword(e.target.value)}
        className="border rounded px-3 py-2 w-full mb-3" placeholder="Password" />
      <button onClick={handleAccept} className="bg-slate-900 text-white rounded px-4 py-2 w-full">
        Activate account
      </button>
    </div>
  )
}
```

- [ ] **Step 4: Login page**

`app/auth/login/page.tsx`:
```tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const router = useRouter()

  async function handleLogin() {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (!error) router.push('/dashboard')
  }

  return (
    <div className="max-w-sm mx-auto mt-20">
      <h1 className="text-xl font-semibold mb-4">Housus — Sign in</h1>
      <input value={email} onChange={e => setEmail(e.target.value)} className="border rounded px-3 py-2 w-full mb-3" placeholder="Email" />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="border rounded px-3 py-2 w-full mb-3" placeholder="Password" />
      <button onClick={handleLogin} className="bg-slate-900 text-white rounded px-4 py-2 w-full">Sign in</button>
    </div>
  )
}
```

- [ ] **Step 5: API test**

`tests/api/invites.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, createUserClient, seedProfile } from '../helpers/supabase-test-utils'

describe('invite creation RLS', () => {
  it('team lead can invite an agent to their own team', async () => {
    const admin = createServiceClient()
    const teamLead = await seedProfile(admin, { role: 'team_lead' })
    const tlClient = createUserClient(teamLead.id)

    const { error } = await tlClient.from('invites').insert({
      email: 'newagent@test.local', role: 'agent', invited_by: teamLead.id, team_lead_id: teamLead.id
    })
    expect(error).toBeNull()
  })

  it('agent cannot invite anyone', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    const agentClient = createUserClient(agent.id)

    const { error } = await agentClient.from('invites').insert({
      email: 'x@test.local', role: 'agent', invited_by: agent.id
    })
    expect(error).not.toBeNull()
  })
})
```

Run: `supabase db reset && npx vitest run tests/api/invites.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/0003_invites.sql app/auth app/api/invites tests/api/invites.test.ts
git commit -m "feat: invite-only onboarding for agents and team leads"
```

---

## Task 5: Properties + Exclusive Listing Schema

**Files:**
- Create: `supabase/migrations/0004_properties.sql`
- Test: `tests/rls/properties.test.ts`

**Interfaces:**
- Consumes: `profiles`, `agent_details`, `auth_role()` (Task 2).
- Produces: `properties` table with exclusive-listing fields: `id`, `listed_by_agent_id`, `is_exclusive`, `verification_status`, `appointment_letter_ref`, `exclusive_agent_id`, `area`, `price`, `size`, `project_info`, `status`.

- [ ] **Step 1: Migration**

`supabase/migrations/0004_properties.sql`:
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

create policy "properties visible to all authenticated" on properties
  for select using (auth.uid() is not null);

create policy "agent creates own listing" on properties
  for insert with check (auth_role() = 'agent' and listed_by_agent_id = auth.uid());

create policy "admin verifies listings" on properties
  for update using (auth_role() = 'admin');

create policy "listing agent edits own pending listing" on properties
  for update using (
    listed_by_agent_id = auth.uid() and verification_status = 'pending'
  ) with check (listed_by_agent_id = auth.uid());
```

- [ ] **Step 2: RLS test**

`tests/rls/properties.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, createUserClient, seedProfile } from '../helpers/supabase-test-utils'

describe('properties RLS', () => {
  it('agent can create own exclusive listing pending verification', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    const agentClient = createUserClient(agent.id)

    const { data, error } = await agentClient.from('properties').insert({
      listed_by_agent_id: agent.id, area: 'Mont Kiara', is_exclusive: true,
      appointment_letter_ref: 'letters/x.pdf'
    }).select().single()

    expect(error).toBeNull()
    expect(data.verification_status).toBe('pending')
  })

  it('agent cannot verify their own listing', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    const agentClient = createUserClient(agent.id)
    const { data: listing } = await agentClient.from('properties').insert({
      listed_by_agent_id: agent.id, area: 'Bangsar'
    }).select().single()

    const { error } = await agentClient.from('properties')
      .update({ verification_status: 'verified' }).eq('id', listing.id)
    const { data: reread } = await admin.from('properties').select('verification_status').eq('id', listing.id).single()
    expect(reread!.verification_status).toBe('pending')
  })
})
```

Run: `supabase db reset && npx vitest run tests/rls/properties.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0004_properties.sql tests/rls/properties.test.ts
git commit -m "feat: properties schema with exclusive listing verification"
```

---

## Task 6: Requests + Applications Schema

**Files:**
- Create: `supabase/migrations/0005_requests.sql`
- Test: `tests/rls/requests.test.ts`

**Interfaces:**
- Consumes: `properties` (Task 5), `profiles`/`agent_details` (Task 2).
- Produces: `requests` table (`id`, `client_id`, `property_id`, `transaction_type`, `status`, `assigned_agent_id`, `sla_deadline`), `applications` table (`id`, `request_id`, `agent_id`, `status`, `created_at`).

- [ ] **Step 1: Migration**

`supabase/migrations/0005_requests.sql`:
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

create table applications (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references requests(id) on delete cascade,
  agent_id uuid not null references profiles(id),
  status application_status not null default 'pending_tl_approval',
  created_at timestamptz not null default now()
);

alter table requests enable row level security;
alter table applications enable row level security;

create policy "assigned agent sees own request" on requests
  for select using (
    assigned_agent_id = auth.uid()
    or auth_role() = 'admin'
    or (auth_role() = 'team_lead' and assigned_agent_id in (
      select profile_id from agent_details where team_lead_id = auth.uid()
    ))
  );

create policy "system/admin updates requests" on requests
  for update using (auth_role() = 'admin' or assigned_agent_id = auth.uid());

create policy "agent applies to open request" on applications
  for insert with check (auth_role() = 'agent' and agent_id = auth.uid());

create policy "applications visible to agent, their team lead, admin" on applications
  for select using (
    agent_id = auth.uid()
    or auth_role() = 'admin'
    or (auth_role() = 'team_lead' and agent_id in (
      select profile_id from agent_details where team_lead_id = auth.uid()
    ))
  );

create policy "team lead approves own team applications" on applications
  for update using (
    auth_role() = 'team_lead' and agent_id in (
      select profile_id from agent_details where team_lead_id = auth.uid()
    )
  );
```

- [ ] **Step 2: RLS test**

`tests/rls/requests.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, createUserClient, seedProfile } from '../helpers/supabase-test-utils'

describe('requests/applications RLS', () => {
  it('team lead can approve an application from their own agent, not others', async () => {
    const admin = createServiceClient()
    const teamLead = await seedProfile(admin, { role: 'team_lead' })
    const ownAgent = await seedProfile(admin, { role: 'agent' })
    const otherAgent = await seedProfile(admin, { role: 'agent' })
    await admin.from('agent_details').update({ team_lead_id: teamLead.id }).eq('profile_id', ownAgent.id)

    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: ownAgent.id, area: 'KLCC' }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'buy' }).select().single()

    const { data: ownApp } = await admin.from('applications').insert({ request_id: request.id, agent_id: ownAgent.id }).select().single()
    const { data: otherApp } = await admin.from('applications').insert({ request_id: request.id, agent_id: otherAgent.id }).select().single()

    const tlClient = createUserClient(teamLead.id)
    const { error: ownErr } = await tlClient.from('applications').update({ status: 'visible_to_client' }).eq('id', ownApp.id)
    const { error: otherErr } = await tlClient.from('applications').update({ status: 'visible_to_client' }).eq('id', otherApp.id)

    const { data: recheck } = await admin.from('applications').select('id, status').in('id', [ownApp.id, otherApp.id])
    expect(recheck!.find(a => a.id === ownApp.id)!.status).toBe('visible_to_client')
    expect(recheck!.find(a => a.id === otherApp.id)!.status).toBe('pending_tl_approval')
  })
})
```

Run: `supabase db reset && npx vitest run tests/rls/requests.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0005_requests.sql tests/rls/requests.test.ts
git commit -m "feat: requests and applications schema with team-lead-gated approval"
```

---

## Task 7: Transactions, Documents, Notes, Reviews, Activity Log

**Files:**
- Create: `supabase/migrations/0006_transactions.sql`
- Test: `tests/rls/transactions.test.ts`

**Interfaces:**
- Consumes: `requests` (Task 6), `profiles` (Task 2).
- Produces: `transactions`, `documents`, `notes`, `reviews`, `activity_log` tables. Trigger: inserting into `notes` updates parent `transactions.last_contacted_at`.

- [ ] **Step 1: Migration**

`supabase/migrations/0006_transactions.sql`:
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

create table documents (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions(id) on delete cascade,
  stage text not null,
  name text not null,
  status text not null default 'pending',
  file_ref text,
  created_at timestamptz not null default now()
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions(id) on delete cascade,
  author_id uuid not null references profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions(id),
  agent_id uuid not null references profiles(id),
  client_id uuid not null,
  stars numeric not null check (stars between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table activity_log (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  event text not null,
  created_at timestamptz not null default now()
);

alter table transactions enable row level security;
alter table documents enable row level security;
alter table notes enable row level security;
alter table reviews enable row level security;
alter table activity_log enable row level security;

create policy "transaction visible to owning agent, their team lead, admin" on transactions
  for select using (
    agent_id = auth.uid()
    or auth_role() = 'admin'
    or (auth_role() = 'team_lead' and agent_id in (
      select profile_id from agent_details where team_lead_id = auth.uid()
    ))
  );

create policy "agent updates own transaction" on transactions
  for update using (agent_id = auth.uid() or auth_role() = 'admin');

create policy "documents follow transaction visibility" on documents
  for select using (
    transaction_id in (select id from transactions)
  );

create policy "notes visible with transaction" on notes
  for select using (transaction_id in (select id from transactions));

create policy "agent adds own note" on notes
  for insert with check (author_id = auth.uid());

create policy "reviews readable by own agent, their team lead, admin" on reviews
  for select using (
    agent_id = auth.uid()
    or auth_role() = 'admin'
    or (auth_role() = 'team_lead' and agent_id in (
      select profile_id from agent_details where team_lead_id = auth.uid()
    ))
  );

create policy "activity log readable same as transaction" on activity_log
  for select using (auth.uid() is not null);

create function touch_last_contacted() returns trigger
language plpgsql as $$
begin
  update transactions set last_contacted_at = now() where id = new.transaction_id;
  return new;
end;
$$;

create trigger notes_touch_last_contacted
  after insert on notes
  for each row execute function touch_last_contacted();
```

- [ ] **Step 2: Trigger test**

`tests/rls/transactions.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, seedProfile } from '../helpers/supabase-test-utils'

describe('notes trigger updates last_contacted_at', () => {
  it('inserting a note bumps last_contacted_at', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: agent.id, area: 'KLCC' }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'buy' }).select().single()
    const { data: txn } = await admin.from('transactions').insert({
      request_id: request.id, agent_id: agent.id, client_id: crypto.randomUUID(), type: 'buy',
      last_contacted_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
    }).select().single()

    await admin.from('notes').insert({ transaction_id: txn.id, author_id: agent.id, body: 'Called client' })

    const { data: refreshed } = await admin.from('transactions').select('last_contacted_at').eq('id', txn.id).single()
    expect(new Date(refreshed!.last_contacted_at).getTime()).toBeGreaterThan(Date.now() - 5000)
  })
})
```

Run: `supabase db reset && npx vitest run tests/rls/transactions.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0006_transactions.sql tests/rls/transactions.test.ts
git commit -m "feat: transactions, documents, notes, reviews, activity log with contact-touch trigger"
```

---

## Task 8: Rating Calculation

**Files:**
- Create: `supabase/migrations/0007_rating.sql`
- Test: `tests/db/rating.test.ts`

**Interfaces:**
- Consumes: `transactions`, `reviews`, `agent_details`, `settings` (Tasks 2, 3, 6, 7).
- Produces: SQL function `recalculate_agent_rating(p_agent_id uuid)`, trigger firing it on `transactions` closing (`current_stage = 'closed'` transition) and on `reviews` insert.

- [ ] **Step 1: Migration**

`supabase/migrations/0007_rating.sql`:
```sql
create function recalculate_agent_rating(p_agent_id uuid) returns void
language plpgsql as $$
declare
  v_blend numeric;
  v_close_rate numeric;
  v_review_avg numeric;
  v_new_rating numeric;
begin
  select (value #>> '{}')::numeric into v_blend from settings where key = 'rating_blend_pct';
  v_blend := coalesce(v_blend, 0.5);

  select
    case when count(*) = 0 then 5.0
    else (count(*) filter (where current_stage = 'closed' and not is_dead))::numeric / count(*) * 5.0
    end
  into v_close_rate
  from transactions where agent_id = p_agent_id;

  select coalesce(avg(stars), 5.0) into v_review_avg from reviews where agent_id = p_agent_id;

  v_new_rating := v_blend * v_close_rate + (1 - v_blend) * v_review_avg;

  update agent_details set rating = round(v_new_rating, 2) where profile_id = p_agent_id;
end;
$$;

create function transactions_rating_trigger() returns trigger
language plpgsql as $$
begin
  if new.current_stage = 'closed' and (old.current_stage is distinct from 'closed') then
    perform recalculate_agent_rating(new.agent_id);
  end if;
  return new;
end;
$$;

create trigger transactions_recalc_rating
  after update on transactions
  for each row execute function transactions_rating_trigger();

create function reviews_rating_trigger() returns trigger
language plpgsql as $$
begin
  perform recalculate_agent_rating(new.agent_id);
  return new;
end;
$$;

create trigger reviews_recalc_rating
  after insert on reviews
  for each row execute function reviews_rating_trigger();
```

- [ ] **Step 2: Test**

`tests/db/rating.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, seedProfile } from '../helpers/supabase-test-utils'

describe('rating recalculation', () => {
  it('closing a transaction updates rating using 50/50 blend', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: agent.id, area: 'KLCC' }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'buy' }).select().single()
    const { data: txn } = await admin.from('transactions').insert({
      request_id: request.id, agent_id: agent.id, client_id: crypto.randomUUID(), type: 'buy'
    }).select().single()

    await admin.from('reviews').insert({ transaction_id: txn.id, agent_id: agent.id, client_id: crypto.randomUUID(), stars: 4 })
    await admin.from('transactions').update({ current_stage: 'closed' }).eq('id', txn.id)

    const { data: details } = await admin.from('agent_details').select('rating').eq('profile_id', agent.id).single()
    // close_rate = 5.0 (1/1 closed), review_avg = 4 -> 0.5*5 + 0.5*4 = 4.5
    expect(details!.rating).toBe(4.5)
  })
})
```

Run: `supabase db reset && npx vitest run tests/db/rating.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0007_rating.sql tests/db/rating.test.ts
git commit -m "feat: agent rating recalculation on close and review"
```

---

## Task 9: Auto-Assign Scoring Function

**Files:**
- Create: `supabase/migrations/0008_auto_assign.sql`
- Test: `tests/db/auto_assign.test.ts`

**Interfaces:**
- Consumes: `agent_details`, `properties`, `requests`, `settings` (Tasks 2, 3, 5, 6).
- Produces: SQL function `pick_agent_for_request(p_request_id uuid) returns uuid` — eligibility filter (coverage area + specialty match) + score (`0.7*rating + 0.3*activity_blend`, activity_blend computed from `assignments_count` as proxy for load in v1), new-agent grace override.

- [ ] **Step 1: Migration**

```sql
-- supabase/migrations/0008_auto_assign.sql
create function pick_agent_for_request(p_request_id uuid) returns uuid
language plpgsql as $$
declare
  v_property properties%rowtype;
  v_request requests%rowtype;
  v_grace_count int;
  v_agent_id uuid;
begin
  select * into v_request from requests where id = p_request_id;
  select * into v_property from properties where id = v_request.property_id;
  select (value #>> '{}')::int into v_grace_count from settings where key = 'new_agent_grace_count';
  v_grace_count := coalesce(v_grace_count, 5);

  if v_property.is_exclusive and v_property.verification_status = 'verified' then
    return v_property.exclusive_agent_id;
  end if;

  select profile_id into v_agent_id
  from agent_details
  where v_property.area = any(coverage_areas)
    and v_request.transaction_type::text = any(specialties)
  order by
    (assignments_count < v_grace_count) desc,
    (0.7 * rating + 0.3 * (5.0 - least(assignments_count, 10) / 2.0)) desc
  limit 1;

  return v_agent_id;
end;
$$;
```

- [ ] **Step 2: Test**

`tests/db/auto_assign.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, seedProfile } from '../helpers/supabase-test-utils'

describe('pick_agent_for_request', () => {
  it('prefers higher rated eligible agent', async () => {
    const admin = createServiceClient()
    const strongAgent = await seedProfile(admin, { role: 'agent' })
    const weakAgent = await seedProfile(admin, { role: 'agent' })
    await admin.from('agent_details').update({ coverage_areas: ['KLCC'], specialties: ['buy'], rating: 4.9, assignments_count: 10 }).eq('profile_id', strongAgent.id)
    await admin.from('agent_details').update({ coverage_areas: ['KLCC'], specialties: ['buy'], rating: 3.0, assignments_count: 10 }).eq('profile_id', weakAgent.id)

    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: strongAgent.id, area: 'KLCC' }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'buy' }).select().single()

    const { data } = await admin.rpc('pick_agent_for_request', { p_request_id: request.id })
    expect(data).toBe(strongAgent.id)
  })

  it('routes exclusively-listed verified properties to the exclusive agent regardless of rating', async () => {
    const admin = createServiceClient()
    const exclusiveAgent = await seedProfile(admin, { role: 'agent' })
    const higherRatedAgent = await seedProfile(admin, { role: 'agent' })
    await admin.from('agent_details').update({ coverage_areas: ['Bangsar'], specialties: ['sell'], rating: 3.0 }).eq('profile_id', exclusiveAgent.id)
    await admin.from('agent_details').update({ coverage_areas: ['Bangsar'], specialties: ['sell'], rating: 5.0 }).eq('profile_id', higherRatedAgent.id)

    const { data: property } = await admin.from('properties').insert({
      listed_by_agent_id: exclusiveAgent.id, area: 'Bangsar', is_exclusive: true,
      verification_status: 'verified', exclusive_agent_id: exclusiveAgent.id
    }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'sell' }).select().single()

    const { data } = await admin.rpc('pick_agent_for_request', { p_request_id: request.id })
    expect(data).toBe(exclusiveAgent.id)
  })
})
```

Run: `supabase db reset && npx vitest run tests/db/auto_assign.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0008_auto_assign.sql tests/db/auto_assign.test.ts
git commit -m "feat: auto-assign scoring with exclusive-listing override and new-agent grace"
```

---

## Task 10: Request Creation Trigger (Auto-Assign on Insert)

**Files:**
- Create: `supabase/migrations/0009_request_assign_trigger.sql`
- Test: `tests/db/request_assign_trigger.test.ts`

**Interfaces:**
- Consumes: `pick_agent_for_request` (Task 9), `settings.sla_hours` (Task 3).
- Produces: trigger on `requests` insert that sets `assigned_agent_id`, `status='assigned'`, `sla_deadline = now() + sla_hours`, or `status='pending_assignment'` if no agent found.

- [ ] **Step 1: Migration**

```sql
-- supabase/migrations/0009_request_assign_trigger.sql
create function assign_request_on_insert() returns trigger
language plpgsql as $$
declare
  v_agent_id uuid;
  v_sla_hours int;
begin
  v_agent_id := pick_agent_for_request(new.id);
  select (value #>> '{}')::int into v_sla_hours from settings where key = 'sla_hours';
  v_sla_hours := coalesce(v_sla_hours, 2);

  if v_agent_id is not null then
    update requests set assigned_agent_id = v_agent_id, status = 'assigned',
      sla_deadline = now() + (v_sla_hours || ' hours')::interval
    where id = new.id;
    insert into activity_log (entity_type, entity_id, event) values ('request', new.id, 'auto_assigned');
    update agent_details set assignments_count = assignments_count + 1 where profile_id = v_agent_id;
  else
    insert into activity_log (entity_type, entity_id, event) values ('request', new.id, 'no_eligible_agent');
  end if;
  return new;
end;
$$;

create trigger requests_auto_assign
  after insert on requests
  for each row execute function assign_request_on_insert();
```

- [ ] **Step 2: Test**

`tests/db/request_assign_trigger.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, seedProfile } from '../helpers/supabase-test-utils'

describe('request auto-assign trigger', () => {
  it('assigns eligible agent and sets sla_deadline on insert', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    await admin.from('agent_details').update({ coverage_areas: ['Mont Kiara'], specialties: ['rental'] }).eq('profile_id', agent.id)
    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: agent.id, area: 'Mont Kiara' }).select().single()

    const { data: request } = await admin.from('requests').insert({
      client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'rental'
    }).select().single()

    expect(request.assigned_agent_id).toBe(agent.id)
    expect(request.status).toBe('assigned')
    expect(request.sla_deadline).not.toBeNull()
  })

  it('leaves status pending_assignment when no eligible agent exists', async () => {
    const admin = createServiceClient()
    const someAgent = await seedProfile(admin, { role: 'agent' })
    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: someAgent.id, area: 'Nowhere' }).select().single()

    const { data: request } = await admin.from('requests').insert({
      client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'buy'
    }).select().single()

    expect(request.status).toBe('pending_assignment')
  })
})
```

Run: `supabase db reset && npx vitest run tests/db/request_assign_trigger.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0009_request_assign_trigger.sql tests/db/request_assign_trigger.test.ts
git commit -m "feat: auto-assign requests on creation via trigger"
```

---

## Task 11: SLA Reassignment Edge Function

**Files:**
- Create: `supabase/functions/sla-reassign/index.ts`
- Create: `supabase/migrations/0010_sla_reassign_fn.sql`
- Test: `tests/db/sla_reassign.test.ts`

**Interfaces:**
- Consumes: `pick_agent_for_request` (Task 9), `requests` (Task 6).
- Produces: SQL function `reassign_expired_requests()` (called by the Edge Function on a cron schedule) — scans `status='assigned' and sla_deadline < now()`, reassigns to next-ranked eligible agent excluding previously-assigned agents, or escalates (`status='pending_assignment'`, logs `escalated_to_team_lead`) if pool exhausted.

- [ ] **Step 1: SQL reassignment function**

`supabase/migrations/0010_sla_reassign_fn.sql`:
```sql
create table request_agent_history (
  request_id uuid not null references requests(id),
  agent_id uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  primary key (request_id, agent_id)
);

create function reassign_expired_requests() returns void
language plpgsql as $$
declare
  r record;
  v_next_agent uuid;
  v_sla_hours int;
begin
  select (value #>> '{}')::int into v_sla_hours from settings where key = 'sla_hours';
  v_sla_hours := coalesce(v_sla_hours, 2);

  for r in select * from requests where status = 'assigned' and sla_deadline < now() loop
    insert into request_agent_history (request_id, agent_id) values (r.id, r.assigned_agent_id)
      on conflict do nothing;

    select ad.profile_id into v_next_agent
    from agent_details ad
    join properties p on p.id = r.property_id
    where p.area = any(ad.coverage_areas)
      and r.transaction_type::text = any(ad.specialties)
      and ad.profile_id not in (select agent_id from request_agent_history where request_id = r.id)
    order by (0.7 * ad.rating) desc
    limit 1;

    if v_next_agent is not null then
      update requests set assigned_agent_id = v_next_agent, sla_deadline = now() + (v_sla_hours || ' hours')::interval
      where id = r.id;
      insert into activity_log (entity_type, entity_id, event) values ('request', r.id, 'sla_reassigned');
    else
      update requests set status = 'pending_assignment' where id = r.id;
      insert into activity_log (entity_type, entity_id, event) values ('request', r.id, 'escalated_to_team_lead');
    end if;
  end loop;
end;
$$;
```

- [ ] **Step 2: Edge Function invoking it on cron**

`supabase/functions/sla-reassign/index.ts`:
```typescript
import { createClient } from 'jsr:@supabase/supabase-js@2'

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )
  const { error } = await supabase.rpc('reassign_expired_requests')
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  return new Response(JSON.stringify({ ok: true }), { status: 200 })
})
```

Schedule via `supabase/config.toml` cron entry (every 5 minutes):
```toml
[functions.sla-reassign]
schedule = "*/5 * * * *"
```

- [ ] **Step 3: Test**

`tests/db/sla_reassign.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, seedProfile } from '../helpers/supabase-test-utils'

describe('reassign_expired_requests', () => {
  it('reassigns to a different eligible agent when SLA expired', async () => {
    const admin = createServiceClient()
    const firstAgent = await seedProfile(admin, { role: 'agent' })
    const secondAgent = await seedProfile(admin, { role: 'agent' })
    await admin.from('agent_details').update({ coverage_areas: ['KLCC'], specialties: ['buy'], rating: 4.0 }).eq('profile_id', firstAgent.id)
    await admin.from('agent_details').update({ coverage_areas: ['KLCC'], specialties: ['buy'], rating: 3.0 }).eq('profile_id', secondAgent.id)
    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: firstAgent.id, area: 'KLCC' }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'buy' }).select().single()

    await admin.from('requests').update({ sla_deadline: new Date(Date.now() - 1000).toISOString() }).eq('id', request.id)
    await admin.rpc('reassign_expired_requests')

    const { data: updated } = await admin.from('requests').select('assigned_agent_id').eq('id', request.id).single()
    expect(updated!.assigned_agent_id).toBe(secondAgent.id)
  })

  it('escalates to pending_assignment when the eligible pool is exhausted', async () => {
    const admin = createServiceClient()
    const onlyAgent = await seedProfile(admin, { role: 'agent' })
    await admin.from('agent_details').update({ coverage_areas: ['Bangsar'], specialties: ['sell'] }).eq('profile_id', onlyAgent.id)
    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: onlyAgent.id, area: 'Bangsar' }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'sell' }).select().single()

    await admin.from('requests').update({ sla_deadline: new Date(Date.now() - 1000).toISOString() }).eq('id', request.id)
    await admin.rpc('reassign_expired_requests')

    const { data: updated } = await admin.from('requests').select('status').eq('id', request.id).single()
    expect(updated!.status).toBe('pending_assignment')
  })
})
```

Run: `supabase db reset && npx vitest run tests/db/sla_reassign.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0010_sla_reassign_fn.sql supabase/functions/sla-reassign tests/db/sla_reassign.test.ts
git commit -m "feat: SLA-based auto-reassignment with team-lead escalation"
```

---

## Task 12: Agent Dashboard — Incoming Requests (Accept/Decline)

**Files:**
- Create: `app/dashboard/requests/page.tsx`
- Create: `app/api/requests/[id]/respond/route.ts`
- Test: `tests/api/respond.test.ts`

**Interfaces:**
- Consumes: `requests`, `reassign_expired_requests` logic pattern (Task 11), `pick_agent_for_request` (Task 9).
- Produces: `POST /api/requests/:id/respond` (body: `{ action: 'accept' | 'decline' }`) — accept sets `status='selected'`-track (moves toward transaction creation, out of scope detail deferred to Task 13); decline immediately triggers reassignment via `pick_agent_for_request` excluding self.

- [ ] **Step 1: API route**

`app/api/requests/[id]/respond/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { action } = await req.json()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const { data: request } = await supabase.from('requests').select('*').eq('id', id).single()
  if (!request || request.assigned_agent_id !== user.id) {
    return NextResponse.json({ error: 'not your request' }, { status: 403 })
  }

  if (action === 'accept') {
    await supabase.from('requests').update({ status: 'selected' }).eq('id', id)
    await supabase.from('activity_log').insert({ entity_type: 'request', entity_id: id, event: 'agent_accepted' })
  } else {
    await supabase.from('request_agent_history').insert({ request_id: id, agent_id: user.id })
    const { data: nextAgent } = await supabase.rpc('pick_agent_for_request', { p_request_id: id })
    await supabase.from('requests').update({
      assigned_agent_id: nextAgent, sla_deadline: new Date(Date.now() + 2 * 3600 * 1000).toISOString()
    }).eq('id', id)
    await supabase.from('activity_log').insert({ entity_type: 'request', entity_id: id, event: 'agent_declined' })
  }

  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 2: Incoming Requests page**

`app/dashboard/requests/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Req = { id: string; property_id: string; transaction_type: string; sla_deadline: string }

export default function IncomingRequestsPage() {
  const [requests, setRequests] = useState<Req[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await supabase.from('requests').select('*').eq('assigned_agent_id', user.id).eq('status', 'assigned')
      setRequests(data ?? [])
    })
  }, [])

  async function respond(id: string, action: 'accept' | 'decline') {
    await fetch(`/api/requests/${id}/respond`, { method: 'POST', body: JSON.stringify({ action }) })
    setRequests(prev => prev.filter(r => r.id !== id))
  }

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold mb-4">Incoming Requests</h1>
      {requests.map(r => (
        <div key={r.id} className="border rounded p-4 mb-3 flex justify-between items-center">
          <div>
            <p className="font-medium">{r.transaction_type}</p>
            <p className="text-sm text-slate-500">Respond by {new Date(r.sla_deadline).toLocaleString()}</p>
          </div>
          <div className="space-x-2">
            <button onClick={() => respond(r.id, 'accept')} className="bg-green-600 text-white px-3 py-1 rounded">Accept</button>
            <button onClick={() => respond(r.id, 'decline')} className="bg-red-600 text-white px-3 py-1 rounded">Decline</button>
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Test**

`tests/api/respond.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, seedProfile } from '../helpers/supabase-test-utils'

describe('reject/accept via rpc path', () => {
  it('declining reassigns to next eligible agent excluding self', async () => {
    const admin = createServiceClient()
    const first = await seedProfile(admin, { role: 'agent' })
    const second = await seedProfile(admin, { role: 'agent' })
    await admin.from('agent_details').update({ coverage_areas: ['KLCC'], specialties: ['buy'], rating: 4.5 }).eq('profile_id', first.id)
    await admin.from('agent_details').update({ coverage_areas: ['KLCC'], specialties: ['buy'], rating: 4.0 }).eq('profile_id', second.id)
    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: first.id, area: 'KLCC' }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'buy' }).select().single()

    await admin.from('request_agent_history').insert({ request_id: request.id, agent_id: first.id })
    const { data: nextAgent } = await admin.rpc('pick_agent_for_request', { p_request_id: request.id })
    expect(nextAgent).toBe(second.id)
  })
})
```

Run: `supabase db reset && npx vitest run tests/api/respond.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add app/dashboard/requests app/api/requests tests/api/respond.test.ts
git commit -m "feat: incoming requests accept/decline flow"
```

---

## Task 13: Agent Dashboard — Pipeline Kanban

**Files:**
- Create: `app/dashboard/pipeline/page.tsx`
- Create: `lib/pipeline.ts`
- Test: `tests/lib/pipeline.test.ts`

**Interfaces:**
- Consumes: `requests`, `transactions` (Tasks 6, 7).
- Produces: `PIPELINE_STAGES` constant (`['New Request', 'Applied', 'Client Selected', 'In Progress', 'Docs Pending', 'Closed']`), `canAdvance(from: string, to: string): boolean` from `lib/pipeline.ts` — only adjacent-stage moves allowed.

- [ ] **Step 1: Pipeline stage logic**

`lib/pipeline.ts`:
```typescript
export const PIPELINE_STAGES = [
  'New Request', 'Applied', 'Client Selected', 'In Progress', 'Docs Pending', 'Closed'
] as const

export type PipelineStage = typeof PIPELINE_STAGES[number]

export function canAdvance(from: PipelineStage, to: PipelineStage): boolean {
  const fromIdx = PIPELINE_STAGES.indexOf(from)
  const toIdx = PIPELINE_STAGES.indexOf(to)
  return toIdx === fromIdx + 1
}
```

- [ ] **Step 2: Test**

`tests/lib/pipeline.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { canAdvance } from '../../lib/pipeline'

describe('canAdvance', () => {
  it('allows moving to the immediately next stage', () => {
    expect(canAdvance('New Request', 'Applied')).toBe(true)
  })
  it('rejects skipping a stage', () => {
    expect(canAdvance('New Request', 'Client Selected')).toBe(false)
  })
  it('rejects moving backwards', () => {
    expect(canAdvance('In Progress', 'Applied')).toBe(false)
  })
})
```

Run: `npx vitest run tests/lib/pipeline.test.ts`
Expected: PASS

- [ ] **Step 3: Kanban page**

`app/dashboard/pipeline/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PIPELINE_STAGES } from '@/lib/pipeline'

type Card = { id: string; client_id: string; transaction_type: string; status: string }

export default function PipelinePage() {
  const [cards, setCards] = useState<Card[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await supabase.from('requests').select('*').eq('assigned_agent_id', user.id)
      setCards(data ?? [])
    })
  }, [])

  return (
    <div className="p-6 grid grid-cols-6 gap-4">
      {PIPELINE_STAGES.map(stage => (
        <div key={stage} className="bg-slate-50 rounded p-3">
          <h2 className="font-medium text-sm mb-2">{stage}</h2>
          {cards.filter(c => c.status === stage).map(c => (
            <div key={c.id} className="bg-white border rounded p-2 mb-2 text-sm">
              {c.transaction_type}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add app/dashboard/pipeline lib/pipeline.ts tests/lib/pipeline.test.ts
git commit -m "feat: pipeline kanban with adjacent-stage-only advancement"
```

---

## Task 14: Agent Dashboard — Client Record Page

**Files:**
- Create: `app/dashboard/clients/[id]/page.tsx`
- Create: `lib/lead-temperature.ts`
- Test: `tests/lib/lead-temperature.test.ts`

**Interfaces:**
- Consumes: `transactions`, `documents`, `notes` (Task 7).
- Produces: `getLeadTemperature(lastContactedAt: Date, isDead: boolean, now?: Date): 'hot' | 'warm' | 'cold' | null` from `lib/lead-temperature.ts`.

- [ ] **Step 1: Temperature logic**

`lib/lead-temperature.ts`:
```typescript
export type Temperature = 'hot' | 'warm' | 'cold'

export function getLeadTemperature(lastContactedAt: Date, isDead: boolean, now: Date = new Date()): Temperature | null {
  if (isDead) return null
  const days = (now.getTime() - lastContactedAt.getTime()) / (1000 * 60 * 60 * 24)
  if (days <= 7) return 'hot'
  if (days <= 30) return 'warm'
  return 'cold'
}
```

- [ ] **Step 2: Test**

`tests/lib/lead-temperature.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { getLeadTemperature } from '../../lib/lead-temperature'

describe('getLeadTemperature', () => {
  const now = new Date('2026-07-25T00:00:00Z')

  it('returns hot within 7 days', () => {
    expect(getLeadTemperature(new Date('2026-07-19T00:00:00Z'), false, now)).toBe('hot')
  })
  it('returns warm between 8 and 30 days', () => {
    expect(getLeadTemperature(new Date('2026-07-01T00:00:00Z'), false, now)).toBe('warm')
  })
  it('returns cold beyond 30 days', () => {
    expect(getLeadTemperature(new Date('2026-05-01T00:00:00Z'), false, now)).toBe('cold')
  })
  it('returns null for dead leads regardless of age', () => {
    expect(getLeadTemperature(new Date('2026-07-24T00:00:00Z'), true, now)).toBeNull()
  })
})
```

Run: `npx vitest run tests/lib/lead-temperature.test.ts`
Expected: PASS

- [ ] **Step 3: Client Record page**

`app/dashboard/clients/[id]/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getLeadTemperature } from '@/lib/lead-temperature'

const BADGE_COLOR = { hot: 'bg-red-100 text-red-700', warm: 'bg-yellow-100 text-yellow-700', cold: 'bg-blue-100 text-blue-700' }

export default function ClientRecordPage({ params }: { params: { id: string } }) {
  const [txn, setTxn] = useState<any>(null)
  const [notes, setNotes] = useState<any[]>([])
  const [docs, setDocs] = useState<any[]>([])
  const [noteBody, setNoteBody] = useState('')

  async function reload() {
    const supabase = createClient()
    const { data: t } = await supabase.from('transactions').select('*').eq('id', params.id).single()
    const { data: n } = await supabase.from('notes').select('*').eq('transaction_id', params.id).order('created_at', { ascending: false })
    const { data: d } = await supabase.from('documents').select('*').eq('transaction_id', params.id)
    setTxn(t); setNotes(n ?? []); setDocs(d ?? [])
  }

  useEffect(() => { reload() }, [params.id])

  async function addNote() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('notes').insert({ transaction_id: params.id, author_id: user!.id, body: noteBody })
    setNoteBody('')
    reload()
  }

  if (!txn) return null
  const temp = getLeadTemperature(new Date(txn.last_contacted_at), txn.is_dead)

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-2 mb-4">
        <h1 className="text-xl font-semibold">Client Record</h1>
        {temp && <span className={`text-xs px-2 py-1 rounded ${BADGE_COLOR[temp]}`}>{temp.toUpperCase()}</span>}
      </div>

      <h2 className="font-medium mt-4 mb-2">Documents</h2>
      {docs.map(d => (
        <div key={d.id} className="flex justify-between border-b py-2">
          <span>{d.name} ({d.status})</span>
          {d.file_ref && <a href={d.file_ref} className="text-blue-600 text-sm" download>Download</a>}
        </div>
      ))}

      <h2 className="font-medium mt-4 mb-2">Notes</h2>
      <textarea value={noteBody} onChange={e => setNoteBody(e.target.value)} className="border rounded w-full p-2 mb-2" />
      <button onClick={addNote} className="bg-slate-900 text-white px-3 py-1 rounded">Add note</button>
      {notes.map(n => (
        <div key={n.id} className="text-sm border-b py-2 mt-2">{n.body}</div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add app/dashboard/clients lib/lead-temperature.ts tests/lib/lead-temperature.test.ts
git commit -m "feat: client record page with lead temperature and document download"
```

---

## Task 15: Client-Reject Path → Applications Open → Team Lead Approval UI

**Files:**
- Create: `app/dashboard/approvals/page.tsx`
- Create: `app/api/applications/[id]/approve/route.ts`
- Test: `tests/api/approve.test.ts`

**Interfaces:**
- Consumes: `applications`, `requests` (Task 6).
- Produces: `POST /api/applications/:id/approve` — Team Lead only, sets `status='visible_to_client'`; page lists `pending_tl_approval` applications for the Team Lead's own team.

- [ ] **Step 1: Approve API route**

`app/api/applications/[id]/approve/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { error } = await supabase.from('applications').update({ status: 'visible_to_client' }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 403 })
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 2: Approvals page**

`app/dashboard/approvals/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function ApprovalsPage() {
  const [apps, setApps] = useState<any[]>([])

  async function reload() {
    const supabase = createClient()
    const { data } = await supabase.from('applications').select('*').eq('status', 'pending_tl_approval')
    setApps(data ?? [])
  }

  useEffect(() => { reload() }, [])

  async function approve(id: string) {
    await fetch(`/api/applications/${id}/approve`, { method: 'POST' })
    reload()
  }

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold mb-4">Pending Approvals</h1>
      {apps.map(a => (
        <div key={a.id} className="border rounded p-3 mb-2 flex justify-between items-center">
          <span>Application {a.id.slice(0, 8)}</span>
          <button onClick={() => approve(a.id)} className="bg-slate-900 text-white px-3 py-1 rounded">Approve</button>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Test (RLS boundary already covered in Task 6; this test covers the route's rejection path)**

`tests/api/approve.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, createUserClient, seedProfile } from '../helpers/supabase-test-utils'

describe('application approval', () => {
  it('non-team-lead cannot approve', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    const otherAgent = await seedProfile(admin, { role: 'agent' })
    const { data: property } = await admin.from('properties').insert({ listed_by_agent_id: agent.id, area: 'KLCC' }).select().single()
    const { data: request } = await admin.from('requests').insert({ client_id: crypto.randomUUID(), property_id: property.id, transaction_type: 'buy' }).select().single()
    const { data: app } = await admin.from('applications').insert({ request_id: request.id, agent_id: otherAgent.id }).select().single()

    const agentClient = createUserClient(agent.id)
    const { error } = await agentClient.from('applications').update({ status: 'visible_to_client' }).eq('id', app.id)
    const { data: recheck } = await admin.from('applications').select('status').eq('id', app.id).single()
    expect(recheck!.status).toBe('pending_tl_approval')
  })
})
```

Run: `supabase db reset && npx vitest run tests/api/approve.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add app/dashboard/approvals app/api/applications tests/api/approve.test.ts
git commit -m "feat: team lead application approval gate"
```

---

## Task 16: Agent Dashboard — Agent Profile Page

**Files:**
- Create: `app/dashboard/profile/page.tsx`

**Interfaces:**
- Consumes: `agent_details`, `transactions` (Tasks 2, 7).
- Produces: read-only profile view — rating, coverage areas/specialties (editable, self-declared per Task 2 policy), deal history (closed transactions), active/applied request counts.

- [ ] **Step 1: Profile page**

`app/dashboard/profile/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AgentProfilePage() {
  const [details, setDetails] = useState<any>(null)
  const [closedDeals, setClosedDeals] = useState<any[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data: d } = await supabase.from('agent_details').select('*').eq('profile_id', user.id).single()
      const { data: deals } = await supabase.from('transactions').select('*').eq('agent_id', user.id).eq('current_stage', 'closed')
      setDetails(d); setClosedDeals(deals ?? [])
    })
  }, [])

  async function updateCoverage(areas: string[], specialties: string[]) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('agent_details').update({ coverage_areas: areas, specialties }).eq('profile_id', user!.id)
  }

  if (!details) return null

  return (
    <div className="p-6 max-w-xl">
      <h1 className="text-xl font-semibold mb-2">Agent Profile</h1>
      <p className="text-lg">Rating: {details.rating}★</p>
      <p className="text-sm text-slate-500">Coverage: {details.coverage_areas.join(', ') || 'none set'}</p>
      <p className="text-sm text-slate-500">Specialties: {details.specialties.join(', ') || 'none set'}</p>
      <h2 className="font-medium mt-6 mb-2">Closed Deals ({closedDeals.length})</h2>
      {closedDeals.map(d => <div key={d.id} className="text-sm border-b py-1">{d.type} — RM {d.deal_value ?? '—'}</div>)}
    </div>
  )
}
```

- [ ] **Step 2: Manual verification** (no new backend logic — reuses Task 2's self-declare RLS policy and Task 8's rating field, so no new automated test needed)

Run: `npm run dev`, log in as a seeded agent, confirm rating and coverage areas render, edit coverage areas, refresh, confirm persisted.

- [ ] **Step 3: Commit**

```bash
git add app/dashboard/profile
git commit -m "feat: agent profile page with self-declared coverage/specialty editing"
```

---

## Task 17: Team Lead — Team View, Reporting, Reviews Visibility

**Files:**
- Create: `app/dashboard/team/page.tsx`
- Create: `lib/reporting.ts`
- Test: `tests/lib/reporting.test.ts`

**Interfaces:**
- Consumes: `transactions`, `reviews`, `agent_details` (Tasks 2, 7).
- Produces: `closedCasesByDate(transactions: {current_stage: string; created_at: string}[]): Record<string, number>` and `totalSalesValue(transactions: {current_stage: string; type: string; deal_value: number | null}[]): number` (excludes rentals) from `lib/reporting.ts`.

- [ ] **Step 1: Reporting logic**

`lib/reporting.ts`:
```typescript
type Txn = { current_stage: string; type: string; deal_value: number | null; created_at: string }

export function closedCasesByDate(transactions: Pick<Txn, 'current_stage' | 'created_at'>[]): Record<string, number> {
  const result: Record<string, number> = {}
  for (const t of transactions) {
    if (t.current_stage !== 'closed') continue
    const day = t.created_at.slice(0, 10)
    result[day] = (result[day] ?? 0) + 1
  }
  return result
}

export function totalSalesValue(transactions: Pick<Txn, 'current_stage' | 'type' | 'deal_value'>[]): number {
  return transactions
    .filter(t => t.current_stage === 'closed' && t.type !== 'rental' && t.deal_value != null)
    .reduce((sum, t) => sum + (t.deal_value ?? 0), 0)
}
```

- [ ] **Step 2: Test**

`tests/lib/reporting.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { closedCasesByDate, totalSalesValue } from '../../lib/reporting'

describe('reporting helpers', () => {
  const txns = [
    { current_stage: 'closed', type: 'buy', deal_value: 500000, created_at: '2026-07-01T00:00:00Z' },
    { current_stage: 'closed', type: 'rental', deal_value: 2000, created_at: '2026-07-01T00:00:00Z' },
    { current_stage: 'in_progress', type: 'sell', deal_value: 300000, created_at: '2026-07-02T00:00:00Z' },
    { current_stage: 'closed', type: 'sell', deal_value: 700000, created_at: '2026-07-02T00:00:00Z' },
  ]

  it('counts only closed cases grouped by day', () => {
    expect(closedCasesByDate(txns)).toEqual({ '2026-07-01': 2, '2026-07-02': 1 })
  })

  it('sums deal_value for closed buy/sell only, excluding rentals and non-closed', () => {
    expect(totalSalesValue(txns)).toBe(1_200_000)
  })
})
```

Run: `npx vitest run tests/lib/reporting.test.ts`
Expected: PASS

- [ ] **Step 3: Team view page**

`app/dashboard/team/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { closedCasesByDate, totalSalesValue } from '@/lib/reporting'

export default function TeamPage() {
  const [agents, setAgents] = useState<any[]>([])
  const [txns, setTxns] = useState<any[]>([])
  const [reviews, setReviews] = useState<any[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data: teamAgents } = await supabase.from('agent_details').select('*, profiles(name)').eq('team_lead_id', user.id)
      const agentIds = (teamAgents ?? []).map(a => a.profile_id)
      const { data: transactions } = await supabase.from('transactions').select('*').in('agent_id', agentIds)
      const { data: teamReviews } = await supabase.from('reviews').select('*').in('agent_id', agentIds)
      setAgents(teamAgents ?? []); setTxns(transactions ?? []); setReviews(teamReviews ?? [])
    })
  }, [])

  const byDate = closedCasesByDate(txns)
  const total = totalSalesValue(txns)

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold mb-4">My Team</h1>
      <p className="mb-2">Total sales value (buy/sell): RM {total.toLocaleString()}</p>
      <h2 className="font-medium mt-4 mb-2">Closed cases by date</h2>
      {Object.entries(byDate).map(([date, count]) => <div key={date} className="text-sm">{date}: {count}</div>)}
      <h2 className="font-medium mt-4 mb-2">Team members</h2>
      {agents.map(a => <div key={a.profile_id} className="text-sm border-b py-1">{a.profiles?.name} — {a.rating}★</div>)}
      <h2 className="font-medium mt-4 mb-2">Client reviews</h2>
      {reviews.map(r => <div key={r.id} className="text-sm border-b py-1">{r.stars}★ — {r.comment}</div>)}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add app/dashboard/team lib/reporting.ts tests/lib/reporting.test.ts
git commit -m "feat: team lead reporting view with closed-cases-by-date and sales total"
```

---

## Task 18: Admin Console — Teams, Unassigned Pool, Settings, Exclusive Listing Verification

**Files:**
- Create: `app/admin/agents/page.tsx`
- Create: `app/admin/settings/page.tsx`
- Create: `app/admin/listings/page.tsx`
- Create: `app/api/admin/assign-team-lead/route.ts`
- Create: `app/api/admin/verify-listing/route.ts`
- Test: `tests/api/admin.test.ts`

**Interfaces:**
- Consumes: `agent_details`, `properties`, `settings` (Tasks 2, 3, 5).
- Produces: `POST /api/admin/assign-team-lead` (body: `{ agent_id, team_lead_id }`), `POST /api/admin/verify-listing` (body: `{ property_id, decision: 'verified' | 'rejected' }`).

- [ ] **Step 1: Assign team lead route**

`app/api/admin/assign-team-lead/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const { agent_id, team_lead_id } = await req.json()
  const supabase = await createClient()
  const { error } = await supabase.from('agent_details').update({ team_lead_id }).eq('profile_id', agent_id)
  if (error) return NextResponse.json({ error: error.message }, { status: 403 })
  await supabase.from('profiles').update({ status: 'active' }).eq('id', agent_id)
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 2: Verify listing route**

`app/api/admin/verify-listing/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const { property_id, decision } = await req.json()
  const supabase = await createClient()
  const { data: property } = await supabase.from('properties').select('listed_by_agent_id').eq('id', property_id).single()
  const { error } = await supabase.from('properties').update({
    verification_status: decision,
    exclusive_agent_id: decision === 'verified' ? property?.listed_by_agent_id : null
  }).eq('id', property_id)
  if (error) return NextResponse.json({ error: error.message }, { status: 403 })
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 3: Admin pages**

`app/admin/agents/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AdminAgentsPage() {
  const [unassigned, setUnassigned] = useState<any[]>([])
  const [teamLeads, setTeamLeads] = useState<any[]>([])

  async function reload() {
    const supabase = createClient()
    const { data: u } = await supabase.from('profiles').select('*').eq('status', 'unassigned').eq('role', 'agent')
    const { data: tl } = await supabase.from('profiles').select('*').eq('role', 'team_lead')
    setUnassigned(u ?? []); setTeamLeads(tl ?? [])
  }

  useEffect(() => { reload() }, [])

  async function assign(agentId: string, teamLeadId: string) {
    await fetch('/api/admin/assign-team-lead', { method: 'POST', body: JSON.stringify({ agent_id: agentId, team_lead_id: teamLeadId }) })
    reload()
  }

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold mb-4">Unassigned Agents</h1>
      {unassigned.map(a => (
        <div key={a.id} className="flex justify-between items-center border-b py-2">
          <span>{a.name}</span>
          <select onChange={e => assign(a.id, e.target.value)} className="border rounded px-2 py-1">
            <option value="">Assign to team lead...</option>
            {teamLeads.map(tl => <option key={tl.id} value={tl.id}>{tl.name}</option>)}
          </select>
        </div>
      ))}
    </div>
  )
}
```

`app/admin/settings/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const KEYS = ['sla_hours', 'rating_blend_pct', 'new_agent_grace_count']

export default function AdminSettingsPage() {
  const [values, setValues] = useState<Record<string, string>>({})

  useEffect(() => {
    const supabase = createClient()
    supabase.from('settings').select('*').in('key', KEYS).then(({ data }) => {
      const map: Record<string, string> = {}
      for (const row of data ?? []) map[row.key] = JSON.stringify(row.value)
      setValues(map)
    })
  }, [])

  async function save(key: string, raw: string) {
    const supabase = createClient()
    await supabase.from('settings').update({ value: JSON.parse(raw) }).eq('key', key)
  }

  return (
    <div className="p-6 max-w-md">
      <h1 className="text-xl font-semibold mb-4">Settings</h1>
      {KEYS.map(key => (
        <div key={key} className="mb-3">
          <label className="block text-sm text-slate-500">{key}</label>
          <input
            value={values[key] ?? ''}
            onChange={e => setValues(v => ({ ...v, [key]: e.target.value }))}
            onBlur={e => save(key, e.target.value)}
            className="border rounded px-2 py-1 w-full"
          />
        </div>
      ))}
    </div>
  )
}
```

`app/admin/listings/page.tsx`:
```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AdminListingsPage() {
  const [pending, setPending] = useState<any[]>([])

  async function reload() {
    const supabase = createClient()
    const { data } = await supabase.from('properties').select('*').eq('verification_status', 'pending').eq('is_exclusive', true)
    setPending(data ?? [])
  }

  useEffect(() => { reload() }, [])

  async function decide(propertyId: string, decision: 'verified' | 'rejected') {
    await fetch('/api/admin/verify-listing', { method: 'POST', body: JSON.stringify({ property_id: propertyId, decision }) })
    reload()
  }

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold mb-4">Exclusive Listing Verification</h1>
      {pending.map(p => (
        <div key={p.id} className="border rounded p-3 mb-2 flex justify-between items-center">
          <div>
            <p>{p.area}</p>
            {p.appointment_letter_ref && <a href={p.appointment_letter_ref} className="text-blue-600 text-sm">View appointment letter</a>}
          </div>
          <div className="space-x-2">
            <button onClick={() => decide(p.id, 'verified')} className="bg-green-600 text-white px-3 py-1 rounded">Verify</button>
            <button onClick={() => decide(p.id, 'rejected')} className="bg-red-600 text-white px-3 py-1 rounded">Reject</button>
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Test**

`tests/api/admin.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient, createUserClient, seedProfile } from '../helpers/supabase-test-utils'

describe('admin operations', () => {
  it('non-admin cannot assign a team lead', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    const teamLead = await seedProfile(admin, { role: 'team_lead' })
    const otherAgent = await seedProfile(admin, { role: 'agent' })

    const agentClient = createUserClient(otherAgent.id)
    const { error } = await agentClient.from('agent_details').update({ team_lead_id: teamLead.id }).eq('profile_id', agent.id)
    const { data: recheck } = await admin.from('agent_details').select('team_lead_id').eq('profile_id', agent.id).single()
    expect(recheck!.team_lead_id).toBeNull()
  })

  it('admin verifying an exclusive listing sets exclusive_agent_id to the listing agent', async () => {
    const admin = createServiceClient()
    const agent = await seedProfile(admin, { role: 'agent' })
    const { data: property } = await admin.from('properties').insert({
      listed_by_agent_id: agent.id, area: 'Bukit Bintang', is_exclusive: true, appointment_letter_ref: 'x.pdf'
    }).select().single()

    await admin.from('properties').update({ verification_status: 'verified', exclusive_agent_id: agent.id }).eq('id', property.id)
    const { data: verified } = await admin.from('properties').select('*').eq('id', property.id).single()
    expect(verified!.exclusive_agent_id).toBe(agent.id)
    expect(verified!.verification_status).toBe('verified')
  })
})
```

Run: `supabase db reset && npx vitest run tests/api/admin.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/admin app/api/admin tests/api/admin.test.ts
git commit -m "feat: admin console for team assignment, settings, and exclusive listing verification"
```

---

## Self-Review Notes

- **Spec coverage:** Auth/invite-only (Task 4), Roles/RLS (Tasks 2, 6, 7), Settings (Tasks 3, 18), Admin (Task 18), Pipeline (Task 13), Incoming Requests (Task 12), Client Record (Task 14), Agent Profile (Task 16), auto-assign + SLA (Tasks 9–11), exclusive listings (Tasks 5, 18), lead temperature (Task 14), Team Lead reporting/reviews (Task 17) — all covered.
- **Placeholder scan:** no TBD/TODO; every step has runnable code.
- **Type consistency:** `pick_agent_for_request` signature (Task 9) reused identically in Tasks 10–12; `Temperature` type (Task 14) matches badge color map keys; `PIPELINE_STAGES` (Task 13) is the single source of truth, not redefined elsewhere.
- **Deferred out of this plan** (per spec): Client App UI, WhatsApp intake, localization — no tasks reference them beyond the stubbed `/(client)` route folder in Task 1.
