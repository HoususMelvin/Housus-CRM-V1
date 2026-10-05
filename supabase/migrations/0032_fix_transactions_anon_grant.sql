-- 0031 added a narrow anon SELECT grant on transactions but never revoked the
-- default anon grant Supabase applies to new tables (SELECT/INSERT/UPDATE on
-- every column) — so client_id, deal_value, agent_id, commission_rate, etc.
-- were still fully readable AND writable by anon. Follow the established
-- pattern from 0021_restrict_public_columns.sql: revoke everything, then
-- grant back only what the tracker needs.

revoke all on transactions from anon;
grant select (id, type, current_stage, created_at) on transactions to anon;
