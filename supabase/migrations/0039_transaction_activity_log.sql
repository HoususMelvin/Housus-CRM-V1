-- Auto-record an activity_log entry whenever a transaction is created or its
-- stage changes, so every stage -- including "New Request" on day one -- has
-- at least one recorded activity. Logging lives in a trigger (not the
-- advanceStage action) so every path that changes current_stage -- the
-- Pipeline board drag-and-drop, the new "Next stage" button, anything added
-- later -- is guaranteed to log, instead of relying on each call site to
-- remember to.

create policy "activity_log_select_txn_party" on activity_log for select
using (
  entity_type = 'transaction'
  and entity_id in (
    select id from transactions where agent_id = auth.uid()
    or auth_role() = 'admin'
    or (auth_role() = 'team_lead' and agent_id in (select profile_id from agent_details where team_lead_id = auth.uid()))
  )
);

create function log_transaction_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into activity_log (entity_type, entity_id, event) values ('transaction', new.id, 'Created — ' || new.current_stage);
  return new;
end;
$$;

create trigger trg_log_transaction_created
  after insert on transactions
  for each row execute function log_transaction_created();

create function log_transaction_stage_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.current_stage is distinct from old.current_stage then
    insert into activity_log (entity_type, entity_id, event) values ('transaction', new.id, 'Moved to ' || new.current_stage);
  end if;
  return new;
end;
$$;

create trigger trg_log_transaction_stage_change
  after update of current_stage on transactions
  for each row execute function log_transaction_stage_change();
