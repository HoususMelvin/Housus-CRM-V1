# Module: Incoming Requests + Auto-Assign / SLA Engine

Plan reference: Tasks 9, 10, 11, 12. Spec reference: [design doc §Core Flows — Auto-assign + SLA](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md#core-flows).

## Why this exists

This is the module that makes Housus a *marketplace* instead of a lead-dumping ground: a new client request should land on the right agent's desk automatically, and if that agent doesn't respond in time, it should move on without a human having to notice and intervene. Three pieces work together — scoring, assignment-on-insert, and timeout reassignment — plus the agent-facing accept/decline screen that's the human half of the loop.

## Supabase mechanics

- **`pick_agent_for_request(p_request_id)`** (Postgres function, Task 9) — the single scoring function every other piece calls. Eligibility = `coverage_areas` contains the property's area AND `specialties` contains the request's transaction type. Score = `0.7 × rating + 0.3 × activity_blend` (v1: `assignments_count`-derived proxy for load). New agents (`assignments_count < new_agent_grace_count`) are force-ranked above everyone else regardless of score. Exclusive, verified properties short-circuit straight to `exclusive_agent_id` — see [Exclusive Listings](10-exclusive-listings.md).
- **`assign_request_on_insert()` trigger** (Task 10) — fires `after insert on requests`. Calls `pick_agent_for_request`, sets `assigned_agent_id`, `status='assigned'`, `sla_deadline = now() + sla_hours` (read from [Settings](03-settings.md)). No eligible agent → `status='pending_assignment'`, logged to `activity_log`, surfaces in the [Admin Console](04-admin-console.md).
- **`reassign_expired_requests()` + `sla-reassign` Edge Function** (Task 11) — cron (every 5 min via `supabase/config.toml`) scans `status='assigned' and sla_deadline < now()`. Records the expired agent in `request_agent_history` (so they're excluded from re-selection), re-runs the eligibility+score query excluding history, reassigns with a fresh deadline, or escalates to `pending_assignment` if the pool is exhausted.
- **`POST /api/requests/:id/respond`** (Task 12) — the agent's manual half: `accept` moves the request to `selected`; `decline` inserts into `request_agent_history` immediately (same exclusion mechanism as an SLA timeout) and calls `pick_agent_for_request` again for the next candidate.

## User experience flow

**Happy path:**
1. A request is created (client submits, or in v1 test data, inserted directly) tied to a property and transaction type.
2. The insert trigger fires immediately: eligible agents are scored, the top one is assigned, `sla_deadline` is set.
3. That agent sees the request appear on `/dashboard/requests` ("Incoming Requests") with a "Respond by" deadline.
4. Agent clicks **Accept** → request moves toward the [Pipeline](05-pipeline.md) ("Client Selected" track). Or clicks **Decline** → immediately reassigned to the next-ranked eligible agent, and it disappears from the declining agent's list.

**SLA timeout path (no manual action):**
1. Agent neither accepts nor declines before `sla_deadline`.
2. The `sla-reassign` Edge Function's next cron tick (≤5 min later) finds the expired assignment.
3. Reassigns to the next eligible agent (excluding the one who timed out), resets the deadline. That new agent now sees it on their Incoming Requests screen — same UI, no indication to them it was a reassignment.
4. If every eligible agent has already timed out or declined, the request falls back to `status='pending_assignment'` and is logged as `escalated_to_team_lead` — it stops looping and needs a human (Team Lead/Admin) to hand-assign.

## Edge cases

- Concurrent SLA-cron-tick and manual-decline racing on the same request — both paths insert into `request_agent_history` (idempotent `on conflict do nothing`) and re-run the same scoring function, so a double-reassignment resolves to "whoever's `pick_agent_for_request` call committed last wins," not a corrupted state. Worth a stricter row-lock if this becomes a measured problem in production.
- No eligible agent from the very first insert (e.g. a property in an area nobody covers) — `status='pending_assignment'` from the start, same escalation surface as an exhausted-pool timeout.
