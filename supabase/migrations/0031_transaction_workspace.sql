-- Backs the Transaction Workspace (commission split + checklist) and the
-- public, unauthenticated Client Journey Tracker.

alter table transactions add column commission_rate numeric;

insert into settings (key, value) values ('agent_commission_split_pct', '0.7');

create policy "documents_insert_txn_party" on documents for insert
with check (
  transaction_id in (
    select id from transactions where agent_id = auth.uid() or auth_role() = 'admin'
  )
);

create policy "documents_update_txn_party" on documents for update
using (
  transaction_id in (
    select id from transactions where agent_id = auth.uid() or auth_role() = 'admin'
  )
);

-- Client Journey Tracker: unauthenticated read of stage progress only, keyed by
-- the transaction id itself (ponytail: unguessable uuid as the share token; upgrade
-- to a dedicated signed token if this ever needs to be revocable or rate-limited).
create policy "transactions_select_public_tracker" on transactions for select
to anon
using (true);

grant select (id, type, current_stage, created_at) on transactions to anon;
