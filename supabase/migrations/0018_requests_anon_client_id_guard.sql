drop policy "requests_insert_anon_lead" on requests;

create policy "requests_insert_anon_lead" on requests for insert
to anon
with check (
  client_name is not null and client_email is not null
  and status = 'pending_assignment'
  and assigned_agent_id is null
  and client_id is null
);
