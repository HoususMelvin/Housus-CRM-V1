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
