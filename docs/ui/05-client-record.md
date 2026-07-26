# UI Page Guide: Client Record

Route: `/dashboard/clients/[id]`. Functional spec: [Client Record + Lead Temperature](../modules/07-client-record-lead-temperature.md). Shell: [02-dashboard-shell.md](02-dashboard-shell.md).

## Layout

Single column, max-width ~640px, three stacked sections: header (with temperature badge), Documents, Notes.

```
┌───────────────────────────────────────────┐
│  Client Record            [ HOT ]          │  ← Canela Light title + badge
│  ───────────────────────────────────────   │
│  Documents                                 │
│  ├ Offer letter (verified)     [Download]  │
│  ├ ID copy (pending)                       │
│  ───────────────────────────────────────   │
│  Notes                                     │
│  [ textarea                            ]   │
│  [  Add note (navy button)  ]              │
│                                             │
│  "Called client, following up Friday"      │
│  "Sent listing shortlist"                  │
└───────────────────────────────────────────┘
```

## Temperature badge

Small pill, top-right of the header, next to the title:

| Temp | Fill | Text |
|---|---|---|
| Hot | `#B5484B` at ~15% opacity | `#B5484B` |
| Warm | `#C9B28A` (sand) at ~25% opacity | navy |
| Cold | `#8B99AE` at ~15% opacity | `#8B99AE` |
| Dead | no badge shown | — |

Label text: "HOT" / "WARM" / "COLD", Avenir Next, small caps, letter-spaced — matches the restrained badge treatment already used for role pills in the shell.

## Documents section

- Each row: file name + status (Avenir Next, navy), status shown as plain text not a coloured badge unless "verified" (sage green text) vs "pending" (stone/navy-60% text) vs "rejected" (brick red text) — kept as text-only distinctions, no chips, to stay quiet on a document list.
- Download link only shown if `file_ref` present, right-aligned, navy text, underline on hover.

## Notes section

- Textarea: ivory fill, stone border, full width, Avenir Next.
- "Add note" button: navy fill, ivory text, right-aligned under the textarea or full-width on mobile.
- Note list below, newest first, each note a simple text block with a thin stone bottom-border separator — no avatar/name needed if it's near-always the assigned agent, but include author name in small stone text if Team Lead can also post notes on the same transaction.

## Empty states

- No documents yet: "No documents uploaded yet." stone text.
- No notes yet: don't show placeholder copy above an empty list — the "Add note" input itself communicates the empty state.
