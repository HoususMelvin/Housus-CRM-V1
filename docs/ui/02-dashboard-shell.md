# UI Page Guide: Dashboard Shell (Nav + Layout)

Applies to every route under `/dashboard` and `/admin`. Functional spec: [Roles & Permissions](../modules/02-roles-permissions.md). Brand tokens: [00-brand-guide.md](00-brand-guide.md).

## Layout

Fixed left sidebar (navy background, ~220px), ivory content area to the right. This is the one dashboard surface where navy is background rather than accent — matching the signage/business-card brand application.

```
┌──────────┬─────────────────────────────────────┐
│  HOUSUS  │  Page title (Canela Light, navy)     │
│  (navy)  │  ───────────────────────────────     │
│          │                                       │
│ ▸ Pipeline│  [ page content, ivory background ]  │
│ ▸ Requests│                                       │
│ ▸ Approvals (Team Lead only)                     │
│ ▸ Team    (Team Lead only)                       │
│ ▸ Profile │                                       │
│          │                                       │
│ (Admin nav swaps to: Agents / Settings / Listings)│
│          │                                       │
│ ── sand divider ──                               │
│ [agent name, role badge]                         │
│ Sign out                                          │
└──────────┴─────────────────────────────────────┘
```

## Nav content per role

- **Agent**: Pipeline, Incoming Requests, Client Records (reached via Pipeline), Profile.
- **Team Lead**: adds Approvals, Team.
- **Admin**: entirely separate nav set — Agents, Settings, Listings (no Pipeline/Requests, admin doesn't run leads). See [Admin Console](../modules/04-admin-console.md).
- Nav items: Avenir Next, ivory text at 70% opacity (inactive), full ivory + sand left-border accent (active) — the one place the sand accent colour is used for "current location."

## Header

- Page title in Canela Light, navy, left-aligned, ~28px.
- Thin sand-colored horizontal rule beneath the title, full content width — recurs on every page as the section-break motif (matches the sand dividers on the brand sheet's typography/logo blocks).
- Right-aligned in the header (optional, on data-heavy pages): a compact role-scoped filter or count, Avenir Next, small, stone/navy-60%.

## Footer / account area

- Bottom of sidebar: agent/admin name + role badge (small pill, sand fill, navy text, e.g. "AGENT" / "TEAM LEAD" / "ADMIN").
- "Sign out" as a quiet text link, ivory at 60% opacity, no button chrome.

## Responsive

Sidebar collapses to icon-only (house/door glyph + tooltips) below ~900px width; content area remains ivory, full-width. No hamburger-drawer pattern needed for the agent/admin dashboard — this is a desk tool, optimize for a normal work window, not mobile-first (the future Client App is the mobile-first surface, out of scope here per [00-overview.md](../modules/00-overview.md)).
