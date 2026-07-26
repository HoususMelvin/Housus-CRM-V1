# UI Page Guide: Admin Console

Routes: `/admin/agents`, `/admin/settings`, `/admin/listings`. Functional spec: [Admin Console](../modules/04-admin-console.md), [Settings](../modules/03-settings.md), [Exclusive Listings](../modules/10-exclusive-listings.md). Shell: [02-dashboard-shell.md](02-dashboard-shell.md) (Admin nav variant).

## `/admin/agents` — Unassigned Agents

Row-list, one unassigned agent per row, matching the "clear the queue" pattern used across the app.

```
┌─────────────────────────────────────────────────┐
│  Unassigned Agents                                │
│  ─────────────────────────────────────────────    │
│  Priya Nair          [ Assign to team lead ▾ ]    │
│  Sam Lee             [ Assign to team lead ▾ ]    │
└─────────────────────────────────────────────────┘
```

- Name: Avenir Next, navy. Dropdown: stone-bordered select, ivory fill, populated with Team Lead names — selecting fires the assignment immediately (no separate Save), same inline-commit pattern as the profile chips.
- Row disappears from the list the moment assignment succeeds.
- Empty state: "No unassigned agents." stone text.

## `/admin/settings`

Single-column form, max-width ~420px — same layout family as [Client Record](05-client-record.md)'s note field: label above, input below, inline-save on blur.

```
┌───────────────────────────────────┐
│  Settings                           │
│  ─────────────────────────────      │
│  sla_hours                          │
│  [ 2                          ]     │
│                                      │
│  rating_blend_pct                   │
│  [ 0.5                        ]     │
│                                      │
│  new_agent_grace_count              │
│  [ 5                          ]     │
└───────────────────────────────────┘
```

- Label: small caps, Avenir Next, stone/navy-60% — these are internal config keys, not consumer-facing copy, so a monospace-leaning treatment (or just plain small text) is appropriate rather than dressing them up as friendly labels.
- Input: ivory fill, stone border, navy text.
- No "Save" button — commits on blur, consistent with the rest of the console's low-friction editing pattern. Consider a small inline confirmation flash (subtle sage checkmark, fades after ~1s) since this page has no other feedback signal for a successful write.

## `/admin/listings` — Exclusive Listing Verification

Row-card list, same family as Approvals/Incoming Requests.

```
┌─────────────────────────────────────────────────┐
│  Bukit Bintang                                    │
│  View appointment letter               [Reject]  │
│                                          [Verify] │
└─────────────────────────────────────────────────┘
```

- Area name: Avenir Next Medium, navy.
- "View appointment letter": navy text link, underline on hover, opens the Storage file in a new tab.
- Two buttons: **Verify** (navy fill, ivory text — the expected/positive action, visually heavier) and **Reject** (outline, brick red text/border, lighter weight) — same visual hierarchy convention as Accept/Decline on [Incoming Requests](03-incoming-requests.md).
- On decision, card is removed from the pending queue immediately.
- Empty state: "No listings pending verification." stone text.
