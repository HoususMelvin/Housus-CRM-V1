# AGENTS.md

Guidance for AI coding agents working in `HoususMelvin/Housus-CRM-V1`.

## Stack & Structure
- **Framework**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Vitest.
- **Backend**: Supabase (Auth, Postgres with RLS, RPCs, DB triggers).
- **Routes (`app/`)**:
  - `app/(public)/`: Public marketing site, listings, compare, agents, market insights.
  - `app/auth/`: `login`, `accept-invite`, `reset-password`.
  - `app/dashboard/`: Agent/team-lead workspace (`page.tsx`, `pipeline`, `clients`, `calendar`, `requests`, `notifications`, `profile`, `transactions`).
  - `app/admin/`: Admin shell (`layout.tsx`, `page.tsx` redirecting to `/admin/agents` — admin subpages not yet implemented).
  - `app/track/[id]/`: Public transaction stage tracker.
- **Data & Actions (`lib/`)**:
  - `lib/actions/`: Next.js Server Actions (`leads.ts`, `requests.ts`, `transactions.ts`, `transaction-workspace.ts`, `appointments.ts`, `profile.ts`, `notifications.ts`).
  - `lib/supabase/`: `client.ts` (browser), `server.ts` (SSR/actions), `public.ts` (anon). Uses `NEXT_PUBLIC_SUPABASE_URL` (base project URL, no `/rest/v1/` suffix) and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  - `lib/auth.ts`: `getCurrentProfile()`, `requireRole()`.
- **Specs**: Read the relevant doc in `docs/modules/`, `docs/ui/`, or `docs/superpowers/` before modifying a module.

## Database Migrations (`supabase/migrations/`)
- Migrations are numbered sequentially (`0001_profiles.sql` through `0043_restrict_anon_lead_insert.sql`). Check `ls supabase/migrations | tail -1` before adding a new one.
- Never edit an existing migration file; fix issues with a new migration.
- Every new table must enable RLS in the same migration that creates it.
- Never apply migrations to a remote Supabase project without explicit user instruction.
- **Current remote DB state (`tjtkaujifkzdwztjdqpe`)**: Only `20260726073604_housus_schema` and `20260726073651_housus_rls` are applied there (a different schema with `closed_deals`, `calendar_events`, `agent_reviews`). None of `CRM-V1`'s 40 migrations (`0001`–`0043`) are applied on it yet, so `tests/rls/` will fail against that project until it is reset and `0001`–`0043` are pushed.

## UI Migration Notes (`Website` → `CRM-V1`)
- `Website` design tokens (`paper`, `surface`, `ink`, `muted`, `line`, `taupe`, `oxblood`, `mahogany`, `onyx`, `accent`, `display` font, `maxWidth.site`) and component utilities (`.container-site`, `.section`, `.eyebrow`, `.field`, `.field-label`, etc.) are layered into `tailwind.config.ts` and `app/globals.css`.
- Keep existing `CRM-V1` tokens (`navy`, `ivory`, `sand`, `stone`, `slate`, `brick`, `sage`, `cream`) and avoid overriding global `body` styles in `app/globals.css` until all dashboard/public pages are migrated.

## Verification
Before merging any branch:
1. `npm run lint`
2. `npm test` (Vitest — unit tests run offline; `tests/rls/` requires a Supabase project with `0001`–`0043` applied)
3. `npm run build`

## Branching & Secrets
- Never commit `.env*` files (except `.env.local.example`), API keys, or `SUPABASE_SERVICE_ROLE_KEY`.
- Never commit or push directly to `main`; use feature branches and PRs.
- Push every feature branch to `origin` (`git push -u origin <branch>`) so it can be pulled across machines; always check/pull `origin/<branch>` first before starting new work.
- Keep a `BRANCH_README.md` on the branch and update it on every push to that branch with 1–2 lines tracking the work being done; remove it before merging into `main` and delete the remote branch after merge.
- Keep changes scoped to the task; do not run repo-wide formatters.
