-- requests_insert_anon_lead required assigned_agent_id IS NULL and
-- status = 'pending_assignment' on the row being inserted. But
-- assign_request_on_insert (a BEFORE INSERT trigger) can set both of those
-- fields when a coverage-area match is found, and Postgres evaluates a
-- WITH CHECK policy against the row *after* BEFORE triggers run. So the
-- moment auto-assign actually succeeds (as intended, once the earlier
-- specialty-mismatch bug was fixed), the insert now fails RLS -- every lead
-- for a property whose area an agent covers was rejected outright.
--
-- Fix: the anon submitter never sets assigned_agent_id/status themselves
-- (submitLead only ever sends status: 'pending_assignment'); those fields
-- are legitimately owned by the trusted SECURITY DEFINER trigger afterward.
-- RLS should only constrain what the anonymous request actually controls.

drop policy "requests_insert_anon_lead" on requests;

create policy "requests_insert_anon_lead" on requests for insert
to anon
with check (
  client_name is not null
  and client_email is not null
  and client_id is null
);
