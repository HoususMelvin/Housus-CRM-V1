# Module: Settings

Plan reference: Task 3. Spec reference: [design doc §Data Model — `settings`](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md#data-model).

## Why this exists

Three business rules that used to be hardcoded constants are instead runtime-tunable by Admin, because they'll get tuned in the first month of real usage without needing a deploy:

- `sla_hours` (default `2`) — how long an agent has to respond before SLA reassignment kicks in.
- `rating_blend_pct` (default `0.5`) — how much of an agent's rating comes from close rate vs. client reviews.
- `new_agent_grace_count` (default `5`) — how many assignments a brand-new agent gets force-ranked to the top of the pool for, before competing on rating alone.

## Supabase mechanics

- **`settings` table**: `key text PK`, `value jsonb`. Storing as `jsonb` (not `text`) means a setting can be a number, string, or later a small object, without a schema migration.
- **RLS**: `select` open to any authenticated user (every role needs to read `sla_hours` to compute deadlines client-side); `all` (insert/update/delete) restricted to `auth_role() = 'admin'`.
- **`getSetting<T>(client, key, fallback)`** (`lib/settings.ts`) — the one place every consumer reads a setting through, so a missing row (shouldn't happen post-seed, but defensive) degrades to a sane default instead of throwing.
- Every Postgres function that needs a setting (`recalculate_agent_rating`, `pick_agent_for_request`, `assign_request_on_insert`, `reassign_expired_requests`) reads it directly with `select value from settings where key = ...` and `coalesce`s to the same default — so app and database agree on defaults even if the app layer is bypassed (e.g. Edge Function cron).

## User experience flow

1. Admin navigates to `/admin/settings`.
2. Page loads current values for the three keys, displayed as plain text inputs pre-filled with the current JSON value.
3. Admin edits a value (e.g. changes `sla_hours` from `2` to `4`), tabs out of the field (`onBlur`).
4. Value is parsed as JSON and written directly via `supabase.from('settings').update(...)` — RLS confirms Admin role, write succeeds.
5. Change takes effect on the **next** request/reassignment cycle — it does not retroactively change `sla_deadline` on requests already in flight (those were computed at insert/reassign time with the setting value at that moment).

## Edge cases

- Non-admin hits the update policy → write rejected at the database, UI shows no persisted change on reload (silent no-op rather than a scary error, since the page shouldn't be reachable by non-admins anyway via route-level role gating).
- Malformed JSON typed into the input → `JSON.parse` throws client-side before the request is even sent; worth a visible inline error if this module gets built out further (not in v1 scope).
