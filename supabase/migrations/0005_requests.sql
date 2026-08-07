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
