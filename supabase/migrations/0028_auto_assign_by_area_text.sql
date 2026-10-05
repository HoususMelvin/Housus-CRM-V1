-- Most public-site leads (QuickInquiryBar, About/Agents/Contact/Listings LeadForm without
-- a specific listing) carry requests.preferred_location text, not a property_id — only the
-- Listing Detail LeadForm attaches a property. Widen auto-assign to match on area text so
-- every lead-capture entry point on the live site actually reaches an agent.

drop function if exists pick_agent_for_request(uuid, transaction_type, uuid);

create or replace function pick_agent_for_request(p_area text, p_transaction_type transaction_type, p_request_id uuid default null)
returns uuid
language sql stable security definer set search_path = public as $$
  select ad.profile_id
  from agent_details ad
  join profiles p on p.id = ad.profile_id
  where p.status = 'active'
    and p_area is not null
    and exists (select 1 from unnest(ad.coverage_areas) ca where lower(trim(ca)) = lower(trim(p_area)))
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
  v_area text;
begin
  if new.assigned_agent_id is null then
    if new.property_id is not null then
      select area into v_area from properties where id = new.property_id;
    else
      v_area := new.preferred_location;
    end if;

    v_agent := pick_agent_for_request(v_area, new.transaction_type, null);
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

create or replace function decline_request(p_request_id uuid) returns void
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
  from requests where id = p_request_id;

  if v_agent is null or v_agent <> auth.uid() then
    raise exception 'not assigned to you';
  end if;

  insert into request_agent_history (request_id, agent_id) values (p_request_id, v_agent)
  on conflict do nothing;

  if v_property_id is not null then
    select area into v_area from properties where id = v_property_id;
  else
    v_area := v_preferred_location;
  end if;

  v_new_agent := pick_agent_for_request(v_area, v_type, p_request_id);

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
