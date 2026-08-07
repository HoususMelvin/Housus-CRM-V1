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
