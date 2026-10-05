-- pick_agent_for_request required `p_transaction_type::text = any(ad.specialties)`,
-- but agent_details.specialties holds free-text property tags ("Residential",
-- "Commercial", ...) never the literal strings 'buy'/'sell'/'rental' -- so this
-- condition was always false and no request could ever auto-assign to any agent,
-- regardless of coverage area. Drop the mismatched filter; coverage area remains
-- the sole eligibility gate.

create or replace function pick_agent_for_request(p_area text, p_transaction_type transaction_type, p_request_id uuid default null)
returns uuid
language sql stable security definer set search_path = public as $$
  select ad.profile_id
  from agent_details ad
  join profiles p on p.id = ad.profile_id
  where p.status = 'active'
    and p_area is not null
    and exists (select 1 from unnest(ad.coverage_areas) ca where lower(trim(ca)) = lower(trim(p_area)))
    and (p_request_id is null or ad.profile_id not in (
      select agent_id from request_agent_history where request_id = p_request_id
    ))
  order by
    (ad.assignments_count < (select (value#>>'{}')::int from settings where key = 'new_agent_grace_count')) desc,
    (0.7 * ad.rating + 0.3 * (100.0 / (ad.assignments_count + 1))) desc
  limit 1;
$$;
