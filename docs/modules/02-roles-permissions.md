# Module: Roles & Permissions (RLS)

Plan reference: Tasks 2, 6, 7. Spec reference: [design doc §Architecture](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md#architecture).

## Why this exists

This is the module every other module depends on — it's not a screen, it's the authorization layer. The rule: **permissions live in Postgres RLS policies, not in `if (user.role === 'admin')` checks scattered across React components.** A frontend bug (forgotten check, stale client cache) can't leak data, because the database itself refuses the row.

## Supabase mechanics

- **`profiles.role`** — enum `agent | team_lead | admin`, set once at invite-accept, never self-editable.
- **`agent_details.team_lead_id`** — nullable FK to `profiles.id`; this single column is what scopes a Team Lead's visibility to "my team."
- **Two helper SQL functions**, defined once in Task 2 and reused by every policy in every later table:
  - `auth_role()` — returns the caller's `profiles.role` (via `auth.uid()`).
  - `auth_team_lead_id()` — returns the caller's own `team_lead_id` (used when an agent needs to know who their lead is, less common than the reverse lookup).
- **Policy shape repeated across `profiles`, `agent_details`, `requests`, `applications`, `transactions`, `reviews`**: `select` allowed if `owner_id = auth.uid()` OR `auth_role() = 'admin'` OR (`auth_role() = 'team_lead'` AND the row's owner is in `select profile_id from agent_details where team_lead_id = auth.uid()`).
- Every table enables RLS the same migration it's created in — there's no "add security later" step.

## User experience flow

There's no dedicated screen for this module — it's felt as the *shape of what each role sees* on every other screen:

1. **Agent logs in** → queries for `requests`, `transactions`, `applications` all implicitly filter to rows where they're the owner. They never see another agent's client, even if they guess the ID and query it directly — the row simply isn't returned.
2. **Team Lead logs in** → same queries, but the policy also matches rows owned by any agent whose `agent_details.team_lead_id = auth.uid()`. Their [Team View](09-team-lead-reporting.md) is powered entirely by this — no separate "team" query, just the normal table with a wider RLS match.
3. **Admin logs in** → `auth_role() = 'admin'` short-circuits every policy to true. Cross-team visibility is a side effect of the same policies, not a separate code path.
4. **A Team Lead tries to approve another team's application** (e.g. by guessing an `applications.id` and calling the approve endpoint) → the `update` policy on `applications` requires `agent_id in (select profile_id from agent_details where team_lead_id = auth.uid())`; the update affects zero rows, the app shows no change, nothing leaks.

## Testing approach

Every RLS policy has a corresponding integration test (`tests/rls/*.test.ts`) that asserts the *negative* case explicitly — e.g. "agent cannot read another agent not on their team" — not just the happy path. This is the module most worth re-testing after any schema change, since a forgotten policy on a new table silently defaults to "admin only can even see it" (RLS enabled with zero policies = zero access).
