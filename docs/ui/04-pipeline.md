# UI Page Guide: Pipeline (Kanban)

Route: `/dashboard/pipeline`. Functional spec: [Pipeline](../modules/05-pipeline.md). Shell: [02-dashboard-shell.md](02-dashboard-shell.md).

## Layout

Six equal-width columns, one per `PIPELINE_STAGES` entry, horizontally scrollable on narrow viewports rather than wrapping (a Kanban should never wrap into two rows).

```
┌──────────┬──────────┬───────────────┬────────────┬─────────────┬─────────┐
│  New     │ Applied  │ Client        │ In         │ Docs        │ Closed  │
│  Request │          │ Selected      │ Progress   │ Pending     │         │
├──────────┼──────────┼───────────────┼────────────┼─────────────┼─────────┤
│ [card]   │ [card]   │  [card]       │  [card]    │  [card]     │ [card]  │
│ [card]   │          │               │            │             │         │
└──────────┴──────────┴───────────────┴────────────┴─────────────┴─────────┘
```

## Column header

Avenir Next Medium, navy, small caps or sentence case, with a card count badge (sand fill, navy text, small pill) — e.g. "In Progress · 4".

## Card anatomy

- Ivory-on-stone card (slightly lighter than the column background, which is a faint stone tint — columns need a subtle background so cards read as "in a lane").
- Transaction type + client-facing area or reference, Avenir Next, navy.
- Small lead-temperature dot if applicable (see [07-client-record.md](07-client-record.md) for the colour mapping) — a quiet visual cue on which cards need attention without leaving the Kanban.
- Clicking a card navigates to the [Client Record](07-client-record.md) page for that transaction.

## Drag interaction

- Card is draggable only to the column immediately to its right or left is **not** offered as a drop target unless `canAdvance` allows it — practically, only "one column to the right" should highlight as a valid drop zone while dragging. Invalid columns should not highlight at all (no red "no" cursor needed, just don't invite the drop).
- On drop, card animates into the new column; no modal/confirmation for a valid adjacent move.
- A "Closed" drop is the one column to visually mark as a small milestone — subtle sand flash or check on drop is enough, no confetti (brand tone is discreet, not celebratory-loud).

## Empty column

Faint dashed stone border placeholder text: "No cards" — Avenir Next, small, stone.
