-- 0054: Month 2 SOW deliverables completion
-- 1. Multi-agent project allocation table (`project_agents`) with RLS.
-- 2. Simplified fair round-robin routing (`pick_agent_for_project` + `pick_agent_for_request`)
--    ordered by fewest `assignments_count`, then oldest `last_assigned_at` (KIV rating/grace formula
--    until enough CRM data is collected), wired into `assign_request_on_insert`,
--    `decline_request`, and `rotate_expired_sla_requests`.
-- 3. Align pipeline stage names with signed SOW V3 Month 2:
--    New Lead -> Contacted -> In Discussion -> Viewing -> Proposal -> Closed.

-- Track when each advisor last received a lead for strict round-robin tie-breaking
alter table public.agent_details add column if not exists last_assigned_at timestamptz;

-- 1. Project-based multi-agent allocation table
create table if not exists public.project_agents (
  property_id uuid not null references public.properties(id) on delete cascade,
  agent_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (property_id, agent_id)
);

create index if not exists project_agents_agent_id_idx on public.project_agents (agent_id);

alter table public.project_agents enable row level security;

revoke all on public.project_agents from anon;

create policy "project_agents_admin_all" on public.project_agents for all
to authenticated
using (public.auth_role() = 'admin')
with check (public.auth_role() = 'admin');

create policy "project_agents_authenticated_select" on public.project_agents for select
to authenticated
using (public.auth_role() in ('agent', 'team_lead', 'admin'));

-- 2. Pick next eligible active agent allocated to a specific project (fair round-robin)
create or replace function public.pick_agent_for_project(
  p_property_id uuid,
  p_request_id uuid default null
) returns uuid
language sql stable security definer set search_path = public as $$
  select pa.agent_id
  from public.project_agents pa
  join public.profiles p on p.id = pa.agent_id
  left join public.agent_details ad on ad.profile_id = pa.agent_id
  where pa.property_id = p_property_id
    and p.status = 'active'
    and (
      p_request_id is null
      or pa.agent_id not in (
        select agent_id from public.request_agent_history where request_id = p_request_id
      )
    )
  order by
    coalesce(ad.assignments_count, 0) asc,
    ad.last_assigned_at asc nulls first,
    pa.created_at asc,
    pa.agent_id asc
  limit 1;
$$;

revoke all on function public.pick_agent_for_project(uuid, uuid) from public;

-- Simplify area-based picker to the same fair round-robin (fewest assignments, oldest last_assigned_at)
create or replace function public.pick_agent_for_request(
  p_area text,
  p_transaction_type transaction_type,
  p_request_id uuid default null
) returns uuid
language sql stable security definer set search_path = public as $$
  select ad.profile_id
  from public.agent_details ad
  join public.profiles p on p.id = ad.profile_id
  where p.status = 'active'
    and p_area is not null
    and exists (
      select 1 from unnest(ad.coverage_areas) ca
      where lower(trim(ca)) = lower(trim(p_area))
    )
    and (
      p_request_id is null
      or ad.profile_id not in (
        select agent_id from public.request_agent_history where request_id = p_request_id
      )
    )
  order by
    ad.assignments_count asc,
    ad.last_assigned_at asc nulls first,
    p.created_at asc,
    ad.profile_id asc
  limit 1;
$$;

-- Update assign_request_on_insert:
-- Priority 1: Repeat client anti-poaching
-- Priority 2: Exclusive listing agent
-- Priority 3: Project-allocated agent pool (multi-agent rotation)
-- Priority 4: Area-based rotation fallback
create or replace function public.assign_request_on_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_agent uuid;
  v_sla_hours numeric;
  v_area text;
begin
  if new.assigned_agent_id is null then
    -- Priority 1 (#1 Anti-poaching): active deal or recent request (30 days)
    if new.client_id is not null then
      select t.agent_id into v_agent
      from public.transactions t
      join public.profiles p on p.id = t.agent_id
      where t.client_id = new.client_id
        and t.is_dead = false
        and p.status = 'active'
      order by t.created_at desc
      limit 1;

      if v_agent is null then
        select r.assigned_agent_id into v_agent
        from public.requests r
        join public.profiles p on p.id = r.assigned_agent_id
        where r.client_id = new.client_id
          and r.assigned_agent_id is not null
          and r.status in ('assigned', 'selected', 'closed')
          and r.created_at >= now() - interval '30 days'
          and p.status = 'active'
        order by r.created_at desc
        limit 1;
      end if;
    end if;

    -- Priority 2 (#3 Exclusive listing agent)
    if v_agent is null and new.property_id is not null then
      select pr.exclusive_agent_id into v_agent
      from public.properties pr
      join public.profiles p on p.id = pr.exclusive_agent_id
      where pr.id = new.property_id
        and pr.is_exclusive = true
        and pr.exclusive_agent_id is not null
        and p.status = 'active';
    end if;

    -- Priority 3: Project-based multi-agent allocation pool
    if v_agent is null and new.property_id is not null then
      v_agent := public.pick_agent_for_project(new.property_id, null);
    end if;

    -- Priority 4: Area-based rotation fallback
    if v_agent is null then
      if new.property_id is not null then
        select area into v_area from public.properties where id = new.property_id;
      else
        v_area := new.preferred_location;
      end if;
      v_agent := public.pick_agent_for_request(v_area, new.transaction_type, null);
    end if;

    if v_agent is not null then
      select (value#>>'{}')::numeric into v_sla_hours from public.settings where key = 'sla_hours';
      new.assigned_agent_id := v_agent;
      new.status := 'assigned';
      new.sla_deadline := now() + (coalesce(v_sla_hours, 2) * interval '1 hour');

      perform set_config('app.internal_assignment_update', 'on', true);
      update public.agent_details
      set assignments_count = assignments_count + 1,
          last_assigned_at = now()
      where profile_id = v_agent;
      perform set_config('app.internal_assignment_update', 'off', true);
    end if;
  end if;
  return new;
end;
$$;

-- Update decline_request to rotate within the project pool first when property_id is set
create or replace function public.decline_request(p_request_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_agent uuid;
  v_new_agent uuid;
  v_property_id uuid;
  v_type transaction_type;
  v_sla_hours numeric;
  v_area text;
  v_preferred_location text;
begin
  select assigned_agent_id, property_id, transaction_type, preferred_location
    into v_agent, v_property_id, v_type, v_preferred_location
  from public.requests where id = p_request_id;

  if v_agent is null or v_agent <> auth.uid() then
    raise exception 'not assigned to you';
  end if;

  insert into public.request_agent_history (request_id, agent_id) values (p_request_id, v_agent)
  on conflict do nothing;

  if v_property_id is not null then
    v_new_agent := public.pick_agent_for_project(v_property_id, p_request_id);
  end if;

  if v_new_agent is null then
    if v_property_id is not null then
      select area into v_area from public.properties where id = v_property_id;
    else
      v_area := v_preferred_location;
    end if;
    v_new_agent := public.pick_agent_for_request(v_area, v_type, p_request_id);
  end if;

  if v_new_agent is not null then
    select (value#>>'{}')::numeric into v_sla_hours from public.settings where key = 'sla_hours';
    update public.requests set assigned_agent_id = v_new_agent, status = 'assigned',
      sla_deadline = now() + (coalesce(v_sla_hours, 2) * interval '1 hour')
    where id = p_request_id;

    perform set_config('app.internal_assignment_update', 'on', true);
    update public.agent_details
    set assignments_count = assignments_count + 1,
        last_assigned_at = now()
    where profile_id = v_new_agent;
    perform set_config('app.internal_assignment_update', 'off', true);
  else
    update public.requests set assigned_agent_id = null, status = 'pending_assignment', sla_deadline = null
    where id = p_request_id;
  end if;
end;
$$;

revoke all on function public.decline_request(uuid) from public;
grant execute on function public.decline_request(uuid) to authenticated;

-- Update rotate_expired_sla_requests to rotate within the project pool first when property_id is set
create or replace function public.rotate_expired_sla_requests() returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_req record;
  v_area text;
  v_next_agent uuid;
  v_sla_hours numeric;
  v_rotated integer := 0;
begin
  select (value#>>'{}')::numeric into v_sla_hours from public.settings where key = 'sla_hours';
  v_sla_hours := coalesce(v_sla_hours, 2);

  for v_req in
    select id, assigned_agent_id, property_id, transaction_type, preferred_location
    from public.requests
    where status = 'assigned'
      and assigned_agent_id is not null
      and sla_deadline is not null
      and sla_deadline < now()
    for update skip locked
  loop
    insert into public.request_agent_history (request_id, agent_id)
    values (v_req.id, v_req.assigned_agent_id)
    on conflict do nothing;

    v_next_agent := null;
    if v_req.property_id is not null then
      v_next_agent := public.pick_agent_for_project(v_req.property_id, v_req.id);
    end if;

    if v_next_agent is null then
      if v_req.property_id is not null then
        select area into v_area from public.properties where id = v_req.property_id;
      else
        v_area := v_req.preferred_location;
      end if;
      v_next_agent := public.pick_agent_for_request(v_area, v_req.transaction_type, v_req.id);
    end if;

    if v_next_agent is not null then
      update public.requests
      set assigned_agent_id = v_next_agent,
          status = 'assigned',
          sla_deadline = now() + (v_sla_hours * interval '1 hour')
      where id = v_req.id;

      perform set_config('app.internal_assignment_update', 'on', true);
      update public.agent_details
      set assignments_count = assignments_count + 1,
          last_assigned_at = now()
      where profile_id = v_next_agent;
      perform set_config('app.internal_assignment_update', 'off', true);
    else
      update public.requests
      set assigned_agent_id = null,
          status = 'pending_assignment',
          sla_deadline = null
      where id = v_req.id;
    end if;

    v_rotated := v_rotated + 1;
  end loop;

  return v_rotated;
end;
$$;

revoke all on function public.rotate_expired_sla_requests() from public;

-- 3. Align existing pipeline stage values & default with signed SOW V3 Month 2
alter table public.transactions alter column current_stage set default 'New Lead';

update public.transactions
set current_stage = case current_stage
  when 'New Request' then 'New Lead'
  when 'started' then 'New Lead'
  when 'Applied' then 'Contacted'
  when 'Client Selected' then 'In Discussion'
  when 'In Progress' then 'Viewing'
  when 'Docs Pending' then 'Proposal'
  else current_stage
end
where current_stage in ('New Request', 'started', 'Applied', 'Client Selected', 'In Progress', 'Docs Pending');

update public.documents
set stage = case stage
  when 'New Request' then 'New Lead'
  when 'started' then 'New Lead'
  when 'Applied' then 'Contacted'
  when 'Client Selected' then 'In Discussion'
  when 'In Progress' then 'Viewing'
  when 'Docs Pending' then 'Proposal'
  else stage
end
where stage in ('New Request', 'started', 'Applied', 'Client Selected', 'In Progress', 'Docs Pending');
