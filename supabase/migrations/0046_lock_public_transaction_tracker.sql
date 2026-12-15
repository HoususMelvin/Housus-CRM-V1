-- Restrict public Client Journey Tracker to single-UUID lookup via RPC.
-- Previously, anon had SELECT (id, type, current_stage, created_at) with USING (true),
-- which allowed listing all transactions via the PostgREST API.

drop policy if exists "transactions_select_public_tracker" on transactions;
revoke select on transactions from anon;

drop function if exists get_public_transaction_status(uuid);
create or replace function get_public_transaction_status(p_id uuid)
returns table (id uuid, type text, current_stage text, is_dead boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, t.type::text, t.current_stage, t.is_dead, t.created_at
  from transactions t
  where t.id = p_id
  limit 1;
$$;

revoke all on function get_public_transaction_status(uuid) from public;
grant execute on function get_public_transaction_status(uuid) to anon, authenticated;
