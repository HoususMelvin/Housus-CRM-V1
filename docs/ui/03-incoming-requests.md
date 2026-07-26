# UI Page Guide: Incoming Requests

Route: `/dashboard/requests`. Functional spec: [Incoming Requests + Auto-Assign/SLA](../modules/06-incoming-requests-autoassign-sla.md). Shell: [02-dashboard-shell.md](02-dashboard-shell.md).

## Layout

Vertical stack of request cards, newest/most-urgent first. Each card is a single row — this screen is meant to be cleared quickly, not browsed.

```
┌─────────────────────────────────────────────────────────┐
│  Buy · Mont Kiara            Respond by 3:45 PM          │
│                                       [Decline] [Accept]  │
└─────────────────────────────────────────────────────────┘
```

## Card anatomy

- Left: transaction type + area, Avenir Next Medium, navy.
- Middle/right-aligned: "Respond by {time}" in Avenir Next, stone/navy-60% — switches to the muted brick red (`#B5484B`) only once within, say, 15 minutes of `sla_deadline`, never earlier. This is the only red on this page and it should stay rare.
- Right: two buttons — **Decline** (outline, brick red text/border, no fill) and **Accept** (solid navy fill, ivory text) — Accept is visually heavier since it's the expected/preferred action.
- Card: ivory fill, stone 1px border, 6px radius, no shadow.

## Empty state

"No incoming requests right now." — centered, Avenir Next, stone/navy-60%, no illustration needed (keep it quiet, not cutesy).

## Interaction

- Clicking Accept or Decline removes the card from the list immediately (optimistic) — no confirmation modal for either action, this list is meant to move fast and both actions are reversible at the system level (decline just reassigns; accept can still be corrected downstream in the Pipeline).
- No drag/reorder on this screen — order is fixed by urgency (`sla_deadline` ascending).

## Related states surfaced elsewhere, not here

Reassignment after decline/timeout happens silently server-side — the agent who received the reassigned request simply sees a new card appear here on their next visit; there is no "this was reassigned to you" badge, keeping the screen uniform regardless of how a request arrived.
