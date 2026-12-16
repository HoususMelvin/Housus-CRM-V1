-- Migration 0047:
-- 1. Add 'property_management' to transaction_type enum and make requests.transaction_type nullable
--    (so general enquiries / MM2H questions can land with transaction_type = NULL until qualified).
-- 2. Create dedicated clients table (external buyers/sellers/renters/owners), with nullable
--    auth_user_id ready for future buyer/seller portal accounts, cleanly separated from staff profiles.
-- 3. Link requests.client_id and transactions.client_id -> clients(id).
-- 4. Add unique slug column to properties so website slugs map 1:1 to Supabase property UUIDs.

alter type transaction_type add value if not exists 'property_management';

alter table requests alter column transaction_type drop not null;

-- Add slug to properties for 1:1 mapping with Website /properties/[slug]
alter table properties add column if not exists slug text;
create unique index if not exists properties_slug_unique_idx on properties (slug) where slug is not null;
grant select (slug) on properties to anon;

-- Dedicated external clients (contacts) table
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  phone_normalized text,
  email text,
  source text not null default 'website',
  lead_quality text check (lead_quality in ('good', 'bad', 'unsure')),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists clients_phone_normalized_unique_idx
  on clients (phone_normalized) where phone_normalized is not null;
create index if not exists clients_email_lower_idx
  on clients (lower(email)) where email is not null;

alter table clients enable row level security;

-- Anon can NEVER read or write clients directly (enquiries go through server-side /api/enquiries)
revoke all on clients from anon;

create policy "clients_admin_all" on clients for all
to authenticated
using (auth_role() = 'admin')
with check (auth_role() = 'admin');

create policy "clients_agent_select_own" on clients for select
to authenticated
using (
  id in (select client_id from requests where assigned_agent_id = auth.uid() and client_id is not null)
  or id in (select client_id from transactions where agent_id = auth.uid() and client_id is not null)
);

create policy "clients_agent_insert" on clients for insert
to authenticated
with check (auth_role() in ('agent', 'team_lead', 'admin'));

create policy "clients_agent_update_own" on clients for update
to authenticated
using (
  id in (select client_id from transactions where agent_id = auth.uid() and client_id is not null)
  or id in (select client_id from requests where assigned_agent_id = auth.uid() and client_id is not null)
);

-- Link requests.client_id and transactions.client_id -> clients(id)
-- Clear any stale unlinked client_ids first so the FK constraint succeeds cleanly.
update requests set client_id = null where client_id is not null and client_id not in (select id from clients);
update transactions set client_id = null where client_id is not null and client_id not in (select id from clients);

alter table requests
  drop constraint if exists requests_client_id_fkey,
  add constraint requests_client_id_fkey foreign key (client_id) references clients(id) on delete set null;

alter table transactions
  drop constraint if exists transactions_client_id_fkey,
  add constraint transactions_client_id_fkey foreign key (client_id) references clients(id) on delete set null;
