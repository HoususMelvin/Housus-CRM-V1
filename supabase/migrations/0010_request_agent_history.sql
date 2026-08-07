create table request_agent_history (
  request_id uuid not null references requests(id),
  agent_id uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  primary key (request_id, agent_id)
);
alter table request_agent_history enable row level security;

create policy "request_agent_history_select_admin" on request_agent_history for select
using (auth_role() = 'admin');
