# Housus — Agent Dashboard + Foundation Design

Status: Approved (pending user's written-spec review)
Date: 2026-07-25

## Scope

This is the **first** of a planned two-part build. It covers the Foundation modules (Auth, Roles & Permissions, Settings, Admin) plus the Agent Dashboard (Pipeline, Incoming Requests, Client Record, Agent Profile, Lead Temperature, Exclusive Listings).

**Out of scope for this spec** (future spec): the Client App (mobile-first discovery/onboarding/agent-selection/transaction-tracker UI). The data model here is built so the Client App can plug into the same tables later. WhatsApp lead capture is explicitly deferred, not part of v1.

## Roles

Three roles, stored on a `profiles` table (1:1 with `auth.users`):

- **Agent** — works leads assigned to them, manages their own clients/pipeline.
- **Team Lead** — has 1..N agents (an agent belongs to exactly one Team Lead at a time). Sees only agents they recruited or that Admin assigned to them.
- **Ops/Admin** (internal Housus staff) — full cross-team visibility and override power.

### Onboarding (invite-only, no self-registration)

- Team Lead sends an email invite to recruit an agent → agent account is created pre-assigned to that Team Lead.
- Admin invites an agent directly, optionally assigning a Team Lead at invite time; if none given, the agent lands in an "unassigned" pool for Admin to assign later.
- Team Lead accounts are created by Admin only.
- No open self-signup for any role.

## Architecture

Single Next.js (App Router) app, Supabase backend (Postgres + Auth + RLS + Storage + Edge Functions).

```
/app
  /dashboard          — Agent Dashboard (this spec), role-gated
    /pipeline
    /requests
    /clients/[id]
    /profile
  /admin              — Ops/Admin console (this spec)
    /agents
    /teams
    /settings
  /(client)           — Client App routes — stubbed only, built in a later spec
  /auth               — login, invite-accept
/lib/supabase         — client + generated types
/supabase/migrations  — schema
/supabase/functions   — sla-reassign cron, rating-recalc
```

RLS policies key off `role`, `team_lead_id` (on agent records), and `agent_id`/`team_lead_id` ownership columns on leads/transactions — an agent sees only their own records, a Team Lead sees their team's, Admin sees all. Permissions are enforced at the database layer, not just in application code, so a missed check in the frontend can't leak another team's data.

## Data Model

- **`profiles`** — id (=auth.users.id), role, name, phone, email, status (`unassigned`/`active`/`suspended`)
- **`agent_details`** — profile_id, team_lead_id (nullable, FK→profiles), coverage_areas[], specialties[] (rent/buy/sell — self-declared by agent), bio, response_time_avg, rating (numeric, starts 5.0), assignments_count
- **`properties`** — photos, price, size, location/area, project info, status; plus exclusive-listing fields: `listed_by_agent_id`, `is_exclusive`, `verification_status` (`pending`/`verified`/`rejected`), `appointment_letter_ref` (Storage path), `exclusive_agent_id`
- **`requests`** — client_id, property_id, transaction_type, status (`pending_assignment`/`assigned`/`rejected_by_client`/`applications_open`/`selected`/`closed`), assigned_agent_id, sla_deadline
- **`applications`** — request_id, agent_id, status (`pending_tl_approval`/`visible_to_client`/`selected`/`not_selected`), timestamps
- **`transactions`** — request_id, agent_id, client_id, type (rental/buy/sell), current_stage, stage_history, deal_value (numeric, buy/sell only — rentals excluded from sales reporting), last_contacted_at, is_dead (bool)
- **`documents`** — transaction_id, stage, name, status, file_ref (Supabase Storage path). Client can upload only; download/verify is agent/team-lead/admin only via Storage RLS.
- **`notes`** — transaction_id or client_id, author_id, body, created_at. Inserting a note updates the parent transaction's `last_contacted_at`.
- **`reviews`** — transaction_id, agent_id, client_id, stars, comment, created_at. Feeds the rating blend; Team Lead can read all reviews for their own team's agents (coaching visibility), Admin sees all, Agent sees only their own.
- **`activity_log`** — auto-generated events (requested/assigned/reassigned/applied/selected/stage advanced), entity_id, entity_type, created_at
- **`settings`** — key/value, admin-editable: `sla_hours` (default 2), `rating_blend_pct` (default 50/50 close-rate/review), `new_agent_grace_count` (default 5)

### Rating formula

`rating = rating_blend_pct × close_rate_score + (1 − rating_blend_pct) × review_score`, recalculated after each transaction closes. New agents seed at 5.0 and are force-ranked to the top of the eligible pool until `assignments_count >= new_agent_grace_count`.

### Auto-assign scoring

Eligibility pool = agents whose `coverage_areas` ∩ property area AND `specialties` include the request's transaction type. Within the pool: `score = 0.7 × rating + 0.3 × activity_blend` (activity_blend = response speed + recent deal volume + active lead load, v1 equal-weighted, tunable).

## Core Flows

**Auto-assign + SLA:**
1. Request created → eligibility filter → scored pool → top agent auto-assigned, `sla_deadline = now() + sla_hours`.
2. Edge Function cron scans for expired, un-responded assignments → reassigns to next-ranked agent, resets deadline, logs event. If pool exhausted, escalates to Team Lead for manual assignment instead of looping forever.
3. Agent Accepts/Declines from the Incoming Requests list. Decline → immediate reassignment.
4. Client can reject the assigned agent at any point → `status='applications_open'` → eligible agents apply → Team Lead must approve each application before the client can see it (`pending_tl_approval → visible_to_client`) → client picks one → others → `not_selected`.

**Exclusive listings:** agent creates a property listing, marks it exclusive, uploads an appointment letter → `pending` verification → Admin reviews the document in the Admin console → verified: `is_exclusive=true`, `exclusive_agent_id` locked, listing flagged "Endorsed" (client-facing badge wired in the future Client App spec, field exists now). For that property, both auto-assign and the client-reject path route solely to `exclusive_agent_id` — no other agent can apply or be assigned. Admin can override (reassign `exclusive_agent_id` or unset `is_exclusive`) for extenuating circumstances, logged to `activity_log`.

**Lead temperature:** computed from `now() - last_contacted_at`, bucketed Hot (≤7 days) / Warm (8–30 days) / Cold (>30 days). Excluded once a transaction is closed or marked dead (`is_dead`). Agent Dashboard has a "Today" view sorted hot-first so agents know who to contact each day.

**Team Lead capabilities:** assign a lead to an agent, approve/reject applications, reassign a client to another agent or Team Lead, view team members' client reviews (coaching), view team reporting — cases closed by date, total sales value (buy/sell only). All scoped by RLS to `team_lead_id`.

**Admin capabilities:** create Team Lead accounts, assign unassigned invited agents to a Team Lead, edit `settings` (SLA hours, rating blend %, new-agent grace count), verify/reject exclusive-listing appointment letters, full cross-team visibility, override any assignment/reassignment.

## Error Handling & Edge Cases

- No eligible agents for a request → sits in `pending_assignment`, flagged in Admin console for manual intervention.
- SLA cron exhausts the eligible pool (all declined/expired) → escalates to Team Lead rather than looping forever.
- Concurrent accept/reassignment race → DB-level constraint/row lock on `requests.status` transitions prevents double-assignment.
- Team Lead approves an application after the client already rejected the whole request → application auto-expires.
- Agent suspended mid-transaction → their open transactions surface in the Admin/Team Lead queue for reassignment.

## Testing

- Unit: rating blend formula, auto-assign scoring/eligibility filter, SLA reassignment loop (incl. exhausted-pool escalation), exclusive-listing lock/override, lead temperature bucketing.
- RLS policy tests: agent isolation, Team Lead team-scoping, Admin full access, exclusive-listing lock blocking non-exclusive agents.
- Integration: full request lifecycle — create → auto-assign → SLA expire → reassign → client reject → applications open → Team Lead approval → client select → transaction → close → rating recalc.

## Open Items Deferred to Later Specs

- Client App UI (discovery, onboarding, agent selection, transaction tracker).
- WhatsApp lead intake.
- Multi-language localization.
