# UI Page Guide: Team View & Approvals (Team Lead)

Routes: `/dashboard/team`, `/dashboard/approvals`. Functional spec: [Team Lead — Team View & Reporting](../modules/09-team-lead-reporting.md). Shell: [02-dashboard-shell.md](02-dashboard-shell.md).

## Team view (`/dashboard/team`)

Single column, stacked sections, in this order (summary first, roster and detail below — a Team Lead opens this to check the pulse, not to drill in immediately):

```
┌───────────────────────────────────────────┐
│  My Team                                   │
│  ─────────────────────────────────────     │
│  Total sales value (buy/sell): RM 1.2M     │  ← Canela Light number, navy
│                                             │
│  Closed cases by date                      │
│  2026-07-24 ▓▓▓▓ 4                         │  ← simple horizontal bar row
│  2026-07-23 ▓▓ 2                           │
│                                             │
│  Team members                              │
│  ├ Alice Tan          4.8★                 │
│  ├ Ben Wong           4.2★                 │
│                                             │
│  Client reviews                            │
│  ★★★★★ "Great communication throughout."   │
└───────────────────────────────────────────┘
```

- Total sales value: the single largest, most prominent number on the page — Canela Light, navy, ~26px, no chart needed for one figure.
- Closed-cases-by-date: simple bar-per-day row (sand-filled bars on ivory, not a full chart library dependency) — Avenir Next labels, count right-aligned.
- Team members: name + rating (star in sand), plain list, click-through to that agent's read-only summary is optional/future — not required for v1.
- Reviews: star rating in sand + comment text, Avenir Next, quoted style, newest first — this section is explicitly for coaching, so keep comments fully visible, not truncated.

## Approvals (`/dashboard/approvals`)

Same row-card pattern as [Incoming Requests](03-incoming-requests.md) — this is also a "clear the queue" screen.

```
┌─────────────────────────────────────────────────┐
│  Application a1b2c3d4                [Approve]   │
└─────────────────────────────────────────────────┘
```

- Card: application short-ID (or, once wired, agent name + request area — preferred over a raw ID once that join is available), single "Approve" button, navy fill, ivory text.
- No "Reject" button on this screen per the current flow (Task 15 only wires approve — rejection/expiry happens automatically when a client selects elsewhere).
- Approving removes the card from the list immediately (optimistic).
- Empty state: "No applications waiting for approval." stone text, centered.
