# migration

- Ported redesigned agent dashboard UI (`DashboardWorkspace`, `RedesignedCalendarView`, `DossierDrawer`, `NewLeadModal`, `HoususEmblems`) and wired `/dashboard/*` routes to live Supabase queries and Server Actions.
- Synced final Website `origin/main` commits (`de54d05`..`c772cd6`) and `origin/agent-dashboard-ui` (`2ca3843`).
- Built full Admin Console (`/admin` Executive Desk, `/admin/agents`, `/admin/leads`, `/admin/listings`, `/admin/settings`) with `lib/actions/admin.ts`, restyled detail/auth/tracker pages, added toggleable sidebars and `StyledSelect`, and fixed property gallery dedupe & remote image `placeholder="blur"`.
- Upgraded to Next.js 15 (`15.5.29`), React 19, and Framer Motion 12.
- Shortened Supabase advisor display names on `/agents` via `formatDisplayAgentName` in `lib/public-data.ts`.
