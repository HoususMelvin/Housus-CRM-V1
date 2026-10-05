-- Lets agents add clients directly to their book (not sourced from a public-site
-- request/property). transactions.request_id becomes optional; manual rows carry
-- their own contact fields instead of joining through requests -> properties.

alter table transactions alter column request_id drop not null;
alter table transactions add column client_name text;
alter table transactions add column client_phone text;
alter table transactions add column client_email text;
alter table transactions add column client_interest text;

create policy "transactions_insert_manual_own" on transactions for insert
with check (agent_id = auth.uid() and request_id is null);

-- Only manually-added rows (request_id is null) can be deleted -- pipeline
-- clients sourced from a real request/transaction stay as an audit trail.
create policy "transactions_delete_manual_own_or_admin" on transactions for delete
using (request_id is null and (agent_id = auth.uid() or auth_role() = 'admin'));
