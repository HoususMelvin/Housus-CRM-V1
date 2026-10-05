-- acceptRequest() (lib/actions/requests.ts) inserts a transactions row when an
-- agent accepts a real (request-linked) request, but no INSERT policy ever
-- existed for that path -- only 0034's manual-client insert policy did, which
-- requires request_id is null. Every "Accept" on a real request silently failed
-- the insert (RLS violation) while requests.status still flipped to 'selected',
-- so the request vanished from Incoming Requests without ever reaching Pipeline/Clients.

create policy "transactions_insert_own_request" on transactions for insert
with check (
  agent_id = auth.uid()
  and request_id is not null
  and request_id in (select id from requests where assigned_agent_id = auth.uid())
);
