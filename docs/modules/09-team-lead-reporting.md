# Module: Team Lead — Team View & Reporting

Plan reference: Task 17. Also touches Task 15 (application approval — see below).

## Why this exists

A Team Lead's job is coaching and unblocking their team, not doing the agents' work. This module gives them: who's on their team and their rating, how the team is performing (closed cases by date, total sales value), what clients are saying (reviews, for coaching conversations), and the one gate they hold — approving an agent's application to an open (client-rejected) request before the client can see it.

## Supabase mechanics

- **Team scoping** is entirely RLS-driven, not a special query: `agent_details` where `team_lead_id = auth.uid()` gets the roster; `transactions`/`reviews` where `agent_id in (that roster)` gets performance data. This is the same mechanism documented in [Roles & Permissions](02-roles-permissions.md) — no separate "team lead API," just wider-matching policies on the normal tables.
- **`closedCasesByDate(transactions)`** (`lib/reporting.ts`) — groups closed transactions by day (`created_at.slice(0, 10)`), pure function over already-fetched rows.
- **`totalSalesValue(transactions)`** — sums `deal_value` for `current_stage='closed' && type !== 'rental'` — the "rentals excluded from sales reporting" global constraint lives here as a filter, not a separate rentals-free table.
- **Application approval** (Task 15, `POST /api/applications/:id/approve`) — flips `applications.status` from `pending_tl_approval` to `visible_to_client`, gated by the "team lead approves own team applications" RLS policy (only for agents on their own team).

## User experience flow

**Team performance view:**
1. Team Lead opens `/dashboard/team`.
2. Page loads their roster (`agent_details` + joined `profiles.name`), the roster's transactions, and the roster's reviews.
3. Displays total sales value (buy/sell only), a day-by-day closed-case count, each team member's name + rating, and a scrollable list of client reviews (star + comment) for coaching.

**Approving an application (client-reject → re-apply path):**
1. A client rejects their assigned agent → request moves to `applications_open` → eligible agents apply → each application starts `pending_tl_approval`.
2. Team Lead opens `/dashboard/approvals`, sees applications from **any** team (all `pending_tl_approval` rows) but can only successfully approve ones from their own agents — approving someone else's is rejected at the database.
3. Team Lead clicks Approve on their own agent's application → `status='visible_to_client'` → client can now see and select from among approved applicants.

## Edge cases

- A Team Lead viewing the approvals list currently sees all pending applications system-wide (the page itself doesn't pre-filter to "my team"), but the approve action is safely gated by RLS regardless — worth tightening the query itself to avoid showing irrelevant rows, not a security gap since the write is already locked down.
- Team roster includes agents Admin assigned as well as ones the Team Lead personally recruited — no distinction in this view, `team_lead_id` is the only signal.
