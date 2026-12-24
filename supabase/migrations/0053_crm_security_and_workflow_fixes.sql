-- 0053: CRM-only security and workflow fixes (no public-frontend surface changed).
-- 1. Fix profiles_lock_role_status() privilege escalation: previously checked
--    `current_user not in ('postgres', 'supabase_admin')` inside a SECURITY DEFINER
--    function owned by postgres, where current_user is ALWAYS 'postgres'.
-- 2. Tighten notes_insert_txn_party RLS so agents can only add notes to transactions
--    they are party to (own deal, team member's deal as team_lead, or admin).
-- 3. Fix decline_request() rotation vs agent_details_lock_fields(): allow the trusted
--    decline_request RPC to bump assignments_count via a transaction-local flag while
--    continuing to block direct non-admin edits to rating/assignments_count/team_lead_id.
-- 4. Enforce 1 transaction per request_id with a partial unique index to stop duplicate
--    transactions from double-accept races.

-- 1. Fix profiles_lock_role_status()
create or replace function public.profiles_lock_role_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role or new.status is distinct from old.status then
    if auth.uid() is not null
       and coalesce(auth.role(), '') <> 'service_role'
       and not exists (
         select 1 from public.profiles where id = auth.uid() and role = 'admin'
       ) then
      raise exception 'role and status can only be changed by an admin';
    end if;
  end if;
  return new;
end;
$$;

-- 2. Tighten notes INSERT policy to transaction parties only
drop policy if exists "notes_insert_txn_party" on public.notes;
create policy "notes_insert_txn_party" on public.notes for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and transaction_id in (
    select id from public.transactions
    where agent_id = (select auth.uid())
       or public.auth_role() = 'admin'
       or (
         public.auth_role() = 'team_lead'
         and agent_id in (
           select profile_id from public.agent_details where team_lead_id = (select auth.uid())
         )
       )
  )
);

-- 3. Allow trusted decline_request RPC to increment assignments_count safely
create or replace function public.agent_details_lock_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and public.auth_role() is distinct from 'admin'
     and coalesce(current_setting('app.internal_assignment_update', true), '') <> 'on' then
    if new.rating is distinct from old.rating
       or new.assignments_count is distinct from old.assignments_count
       or new.team_lead_id is distinct from old.team_lead_id then
      raise exception 'rating, assignments_count, and team_lead_id can only be changed by an admin';
    end if;
  end if;
  return new;
end;
$$;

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
    select area into v_area from public.properties where id = v_property_id;
  else
    v_area := v_preferred_location;
  end if;

  v_new_agent := public.pick_agent_for_request(v_area, v_type, p_request_id);

  if v_new_agent is not null then
    select (value#>>'{}')::numeric into v_sla_hours from public.settings where key = 'sla_hours';
    update public.requests set assigned_agent_id = v_new_agent, status = 'assigned',
      sla_deadline = now() + (coalesce(v_sla_hours, 2) * interval '1 hour')
    where id = p_request_id;

    perform set_config('app.internal_assignment_update', 'on', true);
    update public.agent_details set assignments_count = assignments_count + 1 where profile_id = v_new_agent;
    perform set_config('app.internal_assignment_update', 'off', true);
  else
    update public.requests set assigned_agent_id = null, status = 'pending_assignment', sla_deadline = null
    where id = p_request_id;
  end if;
end;
$$;

revoke all on function public.decline_request(uuid) from public;
grant execute on function public.decline_request(uuid) to authenticated;

-- 4. Prevent duplicate transactions for the same request_id
create unique index if not exists transactions_request_id_unique_idx
  on public.transactions (request_id)
  where request_id is not null;
