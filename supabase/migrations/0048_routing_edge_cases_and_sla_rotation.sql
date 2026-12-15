-- 0048: Routing edge cases (#1 repeat enquirer anti-poaching, #2 unassigned Admin alerts,
-- #3 exclusive listing agent priority, #7 SLA expiry rotation, #9 deactivate @pending.housus.co
-- placeholder agents, and NULL transaction_type safety in notifications).

-- 1. Allow SQL Editor (postgres/supabase_admin) and service_role to update profile role/status
--    while keeping anon/authenticated users strictly locked to admins only.
create or replace function profiles_lock_role_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role or new.status is distinct from old.status then
    if current_user not in ('postgres', 'supabase_admin')
       and coalesce(auth.role(), '') <> 'service_role'
       and not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
      raise exception 'role and status can only be changed by an admin';
    end if;
  end if;
  return new;
end;
$$;

-- 2. Edge Case #9: Deactivate @pending.housus.co placeholder agents so live leads only
--    auto-assign to onboarded staff with real emails.
update profiles
set status = 'unassigned'
where lower(coalesce(email, '')) like '%@pending.housus.co'
  and status = 'active';

-- 3. Edge Cases #1 (repeat client anti-poaching) & #3 (exclusive listing agent priority)
create or replace function assign_request_on_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_agent uuid;
  v_sla_hours numeric;
  v_area text;
begin
  if new.assigned_agent_id is null then
    -- Priority 1 (#1 Anti-poaching): if this client already has an active deal or
    -- recent request (30 days) with an active agent, route back to that same agent.
    if new.client_id is not null then
      select t.agent_id into v_agent
      from transactions t
      join profiles p on p.id = t.agent_id
      where t.client_id = new.client_id
        and t.is_dead = false
        and p.status = 'active'
      order by t.created_at desc
      limit 1;

      if v_agent is null then
        select r.assigned_agent_id into v_agent
        from requests r
        join profiles p on p.id = r.assigned_agent_id
        where r.client_id = new.client_id
          and r.assigned_agent_id is not null
          and r.status in ('assigned', 'selected', 'closed')
          and r.created_at >= now() - interval '30 days'
          and p.status = 'active'
        order by r.created_at desc
        limit 1;
      end if;
    end if;

    -- Priority 2 (#3 Exclusive listing agent): honor active exclusive_agent_id on the property.
    if v_agent is null and new.property_id is not null then
      select pr.exclusive_agent_id into v_agent
      from properties pr
      join profiles p on p.id = pr.exclusive_agent_id
      where pr.id = new.property_id
        and pr.exclusive_agent_id is not null
        and p.status = 'active';
    end if;

    -- Priority 3: Area-based round-robin / score rotation.
    if v_agent is null then
      if new.property_id is not null then
        select area into v_area from properties where id = new.property_id;
      else
        v_area := new.preferred_location;
      end if;
      v_agent := pick_agent_for_request(v_area, new.transaction_type, null);
    end if;

    if v_agent is not null then
      select (value#>>'{}')::numeric into v_sla_hours from settings where key = 'sla_hours';
      new.assigned_agent_id := v_agent;
      new.status := 'assigned';
      new.sla_deadline := now() + make_interval(hours => coalesce(v_sla_hours, 2));
      update agent_details set assignments_count = assignments_count + 1 where profile_id = v_agent;
    end if;
  end if;
  return new;
end;
$$;

-- 4. Edge Case #2 (Unassigned lead Admin alert) + NULL transaction_type crash fix
create or replace function notify_request_assigned() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_type_label text;
  v_location_suffix text;
begin
  v_type_label := coalesce(new.transaction_type::text, 'general enquiry');
  v_location_suffix := coalesce(', ' || nullif(trim(new.preferred_location), ''), '');

  if new.assigned_agent_id is not null
     and (old is null or old.assigned_agent_id is distinct from new.assigned_agent_id) then
    insert into notifications (recipient_id, body)
    values (
      new.assigned_agent_id,
      'New request — ' || v_type_label || v_location_suffix
    );
  elsif new.assigned_agent_id is null
     and new.status = 'pending_assignment'
     and (old is null or old.assigned_agent_id is not null or old.status is distinct from 'pending_assignment') then
    insert into notifications (recipient_id, body)
    select p.id,
           'Unassigned lead (' || coalesce(nullif(trim(new.client_name), ''), 'Client') || ') — ' || v_type_label || v_location_suffix
    from profiles p
    where p.role = 'admin' and p.status = 'active';
  end if;
  return new;
end;
$$;

-- 5. Edge Case #7: SLA expiry auto-rotation function (rotates missed leads to next eligible agent)
create or replace function rotate_expired_sla_requests() returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_req record;
  v_area text;
  v_next_agent uuid;
  v_sla_hours numeric;
  v_rotated integer := 0;
begin
  select (value#>>'{}')::numeric into v_sla_hours from settings where key = 'sla_hours';
  v_sla_hours := coalesce(v_sla_hours, 2);

  for v_req in
    select id, assigned_agent_id, property_id, transaction_type, preferred_location
    from requests
    where status = 'assigned'
      and assigned_agent_id is not null
      and sla_deadline is not null
      and sla_deadline < now()
    for update skip locked
  loop
    insert into request_agent_history (request_id, agent_id)
    values (v_req.id, v_req.assigned_agent_id)
    on conflict do nothing;

    if v_req.property_id is not null then
      select area into v_area from properties where id = v_req.property_id;
    else
      v_area := v_req.preferred_location;
    end if;

    v_next_agent := pick_agent_for_request(v_area, v_req.transaction_type, v_req.id);

    if v_next_agent is not null then
      update requests
      set assigned_agent_id = v_next_agent,
          status = 'assigned',
          sla_deadline = now() + make_interval(hours => v_sla_hours)
      where id = v_req.id;

      update agent_details
      set assignments_count = assignments_count + 1
      where profile_id = v_next_agent;
    else
      -- Exhausted all matching agents: hand back to pending_assignment (triggers Admin alert)
      update requests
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

revoke all on function rotate_expired_sla_requests() from public;

-- Schedule every 5 minutes via pg_cron if the extension is enabled in Supabase
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'housus_rotate_expired_sla') then
      perform cron.unschedule('housus_rotate_expired_sla');
    end if;

    perform cron.schedule(
      'housus_rotate_expired_sla',
      '*/5 * * * *',
      'select public.rotate_expired_sla_requests();'
    );
  end if;
end $$;
