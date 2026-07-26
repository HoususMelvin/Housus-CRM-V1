# UI Page Guide: Agent Profile

Route: `/dashboard/profile`. Functional spec: [Agent Profile](../modules/08-agent-profile.md). Shell: [02-dashboard-shell.md](02-dashboard-shell.md).

## Layout

Single column, max-width ~560px.

```
┌───────────────────────────────────────┐
│  Agent Profile                         │  ← Canela Light title
│  ─────────────────────────────────     │
│  Rating: 4.5★                          │  ← large, sand star
│                                         │
│  Coverage areas                        │
│  [ Mont Kiara ] [ Bangsar ] [ + Add ]  │  ← editable tag chips
│                                         │
│  Specialties                           │
│  [ Buy ] [ Sell ] [ + Add ]            │
│                                         │
│  Closed deals (12)                     │
│  ├ Buy — RM 850,000                    │
│  ├ Sell — RM 1,200,000                 │
└───────────────────────────────────────┘
```

## Rating display

Large numeric (Canela Light, navy, ~24px) + star glyph filled in sand (`#C9B28A`), not gold/yellow — the brand's only "star" colour is the sand accent, keep it consistent with the rating stars mentioned in the palette table.

## Coverage / specialties — editable chips

- Existing values shown as pill chips: ivory fill, stone border, navy text, small "×" to remove.
- "+ Add" chip: dashed stone border, stone text, opens a small inline input or dropdown (area list / rent-buy-sell) rather than a full modal — this is a lightweight, frequent edit, not a form-heavy flow.
- Save is implicit (on blur / on chip add-remove) — no separate "Save changes" button, matching the Settings page's inline-save pattern in [08-admin-settings.md](08-admin-settings.md).

## Closed deals list

- Plain list, Avenir Next, navy text, deal type + value right-aligned. No pagination needed at expected v1 volumes; add if a working agent's list grows past ~1 screen.
- Read-only — no edit affordance here, deals are written by the pipeline flow, not this page.

## Empty states

- No coverage areas / specialties set: chips row shows only the "+ Add" affordance, no placeholder warning text (an agent brand-new to the platform is expected to be empty here briefly).
- No closed deals yet: "No closed deals yet." stone text.
