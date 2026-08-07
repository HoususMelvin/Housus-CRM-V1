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
  alter column property_id drop not null,
  alter column client_id drop not null;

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
