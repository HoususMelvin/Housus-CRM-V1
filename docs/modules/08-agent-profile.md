# Module: Agent Profile

Plan reference: Task 16.

## Why this exists

Two purposes in one page: a mirror for the agent (rating, deal history) and the one place they self-declare the two fields that drive auto-assign eligibility — `coverage_areas` and `specialties`. There's no separate "onboarding wizard" for this; it's editable any time from the same page that shows the rating those declarations feed into.

## Supabase mechanics

- **Read**: `agent_details` (own row, via the "agent_details visible to owner" RLS policy from [Roles & Permissions](02-roles-permissions.md)) joined conceptually with closed `transactions` for deal history.
- **Write**: `update agent_details set coverage_areas, specialties where profile_id = auth.uid()` — allowed because the owner-write policy on `agent_details` permits an agent to edit their own row. Rating itself is **not** editable here — it's read-only, only ever written by `recalculate_agent_rating()` (Task 8), triggered by transaction closes and review inserts.

## User experience flow

1. Agent opens `/dashboard/profile`.
2. Page shows current rating (e.g. "4.5★"), coverage areas, specialties, and a list of closed deals with deal value.
3. Agent edits coverage areas or specialties (e.g. adds a new area they've started covering).
4. Save writes directly to `agent_details` — takes effect on the *next* request scored by `pick_agent_for_request` (see [Incoming Requests](06-incoming-requests-autoassign-sla.md)); does not retroactively touch requests already assigned.
5. Agent scrolls to see closed-deal history — a simple record of what they've closed, no editing here (deals are written by the transaction/pipeline flow, not from this page).

## Edge cases

- Editing coverage/specialties to something overly broad or narrow is an agent's own call in v1 — no admin approval gate on this field, since it's meant to be self-service and immediately useful (an agent picking up a new area shouldn't wait on Admin to start getting matched there).
- No automated test for this page (Task 16 explicitly defers to manual verification) since it reuses the same RLS policy and rating field already covered by Tasks 2 and 8's tests.
