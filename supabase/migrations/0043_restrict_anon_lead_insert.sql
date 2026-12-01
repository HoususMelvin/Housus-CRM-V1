-- 0040 stopped checking assigned_agent_id/status because assign_request_on_insert
-- sets them before WITH CHECK runs. But anon still had Supabase's default grant on
-- every column, so a direct API call could pick the agent and skip auto-assign.
-- Column grants apply to the caller's INSERT, not to what the trigger sets, so limit
-- anon to the columns submitLead() sends.
revoke all on requests from anon;
grant insert (client_name, client_email, client_phone, property_id, transaction_type,
              status, preferred_location, budget_range, square_ft, message) on requests to anon;

-- submitLead() sends status, so it stays granted: only allow the two outcomes
-- auto-assign can produce.
drop policy "requests_insert_anon_lead" on requests;
create policy "requests_insert_anon_lead" on requests for insert
to anon
with check (
  client_name is not null
  and client_email is not null
  and client_id is null
  and status = (case when assigned_agent_id is null then 'pending_assignment' else 'assigned' end)::request_status
);
