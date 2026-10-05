-- Backs the Calendar and Notifications screens from the design handoff.

create table appointments (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references profiles(id),
  transaction_id uuid references transactions(id),
  title text not null,
  type text not null default 'call',
  scheduled_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table appointments enable row level security;

create policy "appointments_select_own_or_admin_or_team" on appointments for select
using (
  agent_id = auth.uid()
  or auth_role() = 'admin'
  or (auth_role() = 'team_lead' and agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
);

create policy "appointments_insert_own" on appointments for insert
with check (agent_id = auth.uid());

create policy "appointments_update_own_or_admin" on appointments for update
using (agent_id = auth.uid() or auth_role() = 'admin');

create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id),
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table notifications enable row level security;

create policy "notifications_select_own" on notifications for select
using (recipient_id = auth.uid());

create policy "notifications_update_own" on notifications for update
using (recipient_id = auth.uid());

-- Notify the agent whenever a request lands or re-lands on their desk.
create or replace function notify_request_assigned() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.assigned_agent_id is not null and (old is null or old.assigned_agent_id is distinct from new.assigned_agent_id) then
    insert into notifications (recipient_id, body)
    values (new.assigned_agent_id, 'New request — ' || new.transaction_type || coalesce(', ' || new.preferred_location, ''));
  end if;
  return new;
end;
$$;

create trigger trg_notify_request_assigned
  after insert or update on requests
  for each row execute function notify_request_assigned();
