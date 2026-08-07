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
