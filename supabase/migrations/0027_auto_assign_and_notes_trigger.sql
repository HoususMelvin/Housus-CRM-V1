-- Auto-assign a newly created request to the best-eligible agent (Task 9/10),
-- and bump transactions.last_contacted_at whenever a note is added (Task 7).

alter table transactions alter column client_id drop not null;

create or replace function pick_agent_for_request(p_property_id uuid, p_transaction_type transaction_type, p_request_id uuid default null)
returns uuid
language sql stable security definer set search_path = public as $$
  select ad.profile_id
  from agent_details ad
  join profiles p on p.id = ad.profile_id
  join properties pr on pr.id = p_property_id
  where p.status = 'active'
    and pr.area = any(ad.coverage_areas)
    and p_transaction_type::text = any(ad.specialties)
    and (p_request_id is null or ad.profile_id not in (
      select agent_id from request_agent_history where request_id = p_request_id
    ))
  order by
    (ad.assignments_count < (select (value#>>'{}')::int from settings where key = 'new_agent_grace_count')) desc,
    (0.7 * ad.rating + 0.3 * (100.0 / (ad.assignments_count + 1))) desc
  limit 1;
$$;

create or replace function assign_request_on_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_agent uuid;
  v_sla_hours numeric;
begin
  if new.assigned_agent_id is null and new.property_id is not null then
    v_agent := pick_agent_for_request(new.property_id, new.transaction_type, null);
    if v_agent is not null then
      select (value#>>'{}')::numeric into v_sla_hours from settings where key = 'sla_hours';
      new.assigned_agent_id := v_agent;
      new.status := 'assigned';
      new.sla_deadline := now() + make_interval(hours => v_sla_hours);
      update agent_details set assignments_count = assignments_count + 1 where profile_id = v_agent;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_assign_request_on_insert
  before insert on requests
  for each row execute function assign_request_on_insert();

create or replace function decline_request(p_request_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_agent uuid;
  v_new_agent uuid;
  v_property_id uuid;
  v_type transaction_type;
  v_sla_hours numeric;
begin
  select assigned_agent_id, property_id, transaction_type into v_agent, v_property_id, v_type
  from requests where id = p_request_id;

  if v_agent is null or v_agent <> auth.uid() then
    raise exception 'not assigned to you';
  end if;

  insert into request_agent_history (request_id, agent_id) values (p_request_id, v_agent)
  on conflict do nothing;

  v_new_agent := pick_agent_for_request(v_property_id, v_type, p_request_id);

  if v_new_agent is not null then
    select (value#>>'{}')::numeric into v_sla_hours from settings where key = 'sla_hours';
    update requests set assigned_agent_id = v_new_agent, status = 'assigned',
      sla_deadline = now() + make_interval(hours => v_sla_hours)
    where id = p_request_id;
    update agent_details set assignments_count = assignments_count + 1 where profile_id = v_new_agent;
  else
    update requests set assigned_agent_id = null, status = 'pending_assignment', sla_deadline = null
    where id = p_request_id;
  end if;
end;
$$;

create or replace function touch_last_contacted() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update transactions set last_contacted_at = now() where id = new.transaction_id;
  return new;
end;
$$;

create trigger trg_touch_last_contacted
  after insert on notes
  for each row execute function touch_last_contacted();
