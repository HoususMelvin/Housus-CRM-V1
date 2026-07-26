# Module: Pipeline (Agent Dashboard)

Plan reference: Task 13. Spec reference: [design doc §Data Model — `requests`/`transactions`](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md#data-model).

## Why this exists

An agent's home screen: every request/transaction they own, laid out as a Kanban across the six stages a deal actually moves through. The constraint that makes this module worth documenting on its own: **stage moves are adjacent-only** — you can't drag a card from "New Request" straight to "Closed." This isn't a UI restriction that a determined user could route around; `canAdvance()` is the single gate any stage-change code path must call.

## Supabase mechanics

- **`PIPELINE_STAGES`** (`lib/pipeline.ts`) — `['New Request', 'Applied', 'Client Selected', 'In Progress', 'Docs Pending', 'Closed']`, the one source of truth for stage names, order, and count. Nothing else redefines this list.
- **`canAdvance(from, to)`** — pure function, `toIndex === fromIndex + 1`. No database call needed for the check itself; it's evaluated client-side before any write is attempted, and the underlying `update` still goes through the "agent updates own transaction" RLS policy from [Roles & Permissions](02-roles-permissions.md).
- **Data source**: `requests` (and eventually `transactions` once a request converts) filtered to `assigned_agent_id = auth.uid()` — the same RLS-scoped query pattern as every other agent-facing screen.

## User experience flow

1. Agent opens `/dashboard/pipeline`.
2. Six columns render, one per stage, populated with the agent's own requests/transactions grouped by current `status`/`current_stage`.
3. Agent drags (or otherwise triggers) a card to the next column.
4. Client checks `canAdvance(currentStage, targetStage)` before firing the write — if the target isn't the immediate next stage, the move is rejected client-side with no request sent.
5. If valid, the stage update is written; the card re-renders in its new column.
6. A card reaching "Closed" is what fires the [rating recalculation](02-roles-permissions.md) trigger on the `transactions` table (Task 8) — the agent doesn't do anything extra for that, it's a side effect of the stage write.

## Edge cases

- Attempting to skip a stage (e.g. "New Request" → "Client Selected") is rejected before any network call — no error toast needed for something the UI shouldn't even allow via drag interaction, but worth a guard if a future bulk-import or admin override tries to set stage directly.
- Moving backwards (e.g. "In Progress" → "Applied") is also rejected — the pipeline is one-directional by design; correcting a mistake is a Team Lead/Admin override path, not a normal agent action.
