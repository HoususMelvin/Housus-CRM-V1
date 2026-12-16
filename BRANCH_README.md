# migration

- Ported redesigned agent dashboard UI (`DashboardWorkspace`, `RedesignedCalendarView`, `DossierDrawer`, `NewLeadModal`, `HoususEmblems`) and wired `/dashboard/*` routes to live Supabase queries and Server Actions.
- Synced Website `origin/main` commits through `47239ad` (G3 corners, `AgentPhoto` background whitening, Our Team card pop-ups & email filtering, Isabel Tan / Zech Pharamond display names, responsive iPad alignment).
- Built full Admin Console (`/admin` Executive Desk, `/admin/agents`, `/admin/leads`, `/admin/listings`, `/admin/settings`) with `lib/actions/admin.ts`, restyled detail/auth/tracker pages, added toggleable sidebars and `StyledSelect`, and fixed property gallery dedupe & remote image `placeholder="blur"`.
- Upgraded to Next.js 15 (`15.5.29`), React 19, and Framer Motion 12.
