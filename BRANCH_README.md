# migration

- Ported redesigned agent dashboard UI (`DashboardWorkspace`, `RedesignedCalendarView`, `DossierDrawer`, `NewLeadModal`, `HoususEmblems`) and wired `/dashboard/*` routes to live Supabase queries and Server Actions.
- Synced Website `origin/main` commits through `d1265fd` (`Reveal.tsx` `amount: "some"`, Lenis smooth scroll, `G3` continuous corners, `assignedAgent.photo` to `EnquiryForm`, desktop `cooperativeGestures`).
- Built full Admin Console (`/admin` Executive Desk, `/admin/agents`, `/admin/leads`, `/admin/listings`, `/admin/settings`) with `lib/actions/admin.ts`, restyled detail/auth/tracker pages, added toggleable sidebars and `StyledSelect`, and fixed property gallery dedupe & remote image `placeholder="blur"`.
- Upgraded to Next.js 15 (`15.5.29`), React 19, and Framer Motion 12.
- Shortened Supabase advisor display names on `/agents` via `formatDisplayAgentName` in `lib/public-data.ts`.
- Updated `AGENTS.md` with current Next 15/React 19 stack, repo split (`Website` vs `CRM-V1`), migration state (`0001`–`0050`), and Netlify/launch env-var checklist.
