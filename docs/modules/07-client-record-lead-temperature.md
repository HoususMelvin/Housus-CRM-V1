# Module: Client Record + Lead Temperature

Plan reference: Task 14. Spec reference: [design doc §Lead temperature](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md#core-flows).

## Why this exists

Once a request converts to a transaction, the agent needs one place to see everything about that client — documents, notes, contact history — and a quick visual signal for *which clients need a call today*. Lead temperature exists so an agent with 40 open clients doesn't have to mentally sort by last-contact date every morning.

## Supabase mechanics

- **`getLeadTemperature(lastContactedAt, isDead, now?)`** (`lib/lead-temperature.ts`) — pure function: `≤7 days → hot`, `8–30 days → warm`, `>30 days → cold`, `is_dead → null` (excluded entirely, shown with no badge). Computed client-side from `transactions.last_contacted_at`, not stored — always reflects "right now," never goes stale from a missed batch job.
- **`transactions.last_contacted_at`** is bumped automatically: the `touch_last_contacted()` trigger (Task 7) fires on every `notes` insert for that transaction, so an agent doesn't need a separate "log contact" action — writing a note *is* the contact log.
- **`documents`** — client uploads only (via Storage RLS, download/verify restricted to agent/Team Lead/Admin); `notes` — any author on the transaction can add, visible to everyone who can see the transaction (same RLS scope as [Roles & Permissions](02-roles-permissions.md)).

## User experience flow

1. Agent opens a client from the [Pipeline](05-pipeline.md) or a client list → `/dashboard/clients/[id]`.
2. Page loads the transaction, its documents, and its notes (newest first).
3. A colored badge next to the page title shows the computed temperature — red "HOT," yellow "WARM," blue "COLD" — or nothing if the deal is marked dead.
4. Agent reviews document statuses (name + status, download link if a file is attached).
5. Agent types a note ("Called client, following up Friday") and clicks Add note.
6. Note is inserted; the trigger bumps `last_contacted_at` to now; page reloads notes and the temperature badge flips back to "HOT" on the next view — no extra step needed to "reset the clock."

## Edge cases

- A transaction with no notes yet still has a `last_contacted_at` (defaulted at transaction creation), so temperature is always computable, never null except for the explicit `is_dead` case.
- Marking a lead dead (`is_dead=true`) — not yet wired to a UI button in this task (schema supports it; the toggle itself would live wherever an agent gives up on a stalled lead) — immediately removes it from temperature-based prioritization regardless of how recently it was contacted.
