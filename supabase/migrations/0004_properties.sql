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
