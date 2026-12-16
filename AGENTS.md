# AGENTS.md

Guidance for AI coding agents working in `HoususMelvin/Housus-CRM-V1`.

## Stack & Structure
- **Framework**: Next.js 15 (`15.5.x`, App Router), React 19, TypeScript, Tailwind CSS, Framer Motion 12, Lenis, Vitest.
- **Backend**: Supabase (Auth, Postgres with RLS, RPCs, DB triggers, Storage buckets `property-photos` and `agent-photos`).
- **Routes (`app/`)**:
  - `app/(public)/`: Public marketing site, properties, new launches, agents, about, careers, contact, market insights.
  - `app/api/`: `agents`, `careers`, `enquiries`, `search`, `chat` (501 stub).
  - `app/auth/`: `login`, `accept-invite`, `reset-password`.
  - `app/dashboard/`: Agent/team-lead workspace (`DashboardWorkspace` across `page.tsx`, `pipeline`, `clients`, `calendar`, `requests`, `notifications`, `profile`) plus `clients/[id]` and `transactions/[id]`.
  - `app/admin/`: Admin Console (`AdminShell`, `page.tsx` Executive Desk, `agents`, `leads`, `listings`, `settings`).
  - `app/track/[id]/`: Public transaction stage tracker (`get_public_transaction_status` RPC).
- **Data & Actions (`lib/`)**:
  - `lib/actions/`: Next.js Server Actions (`admin.ts`, `appointments.ts`, `leads.ts`, `notifications.ts`, `profile.ts`, `requests.ts`, `transaction-workspace.ts`, `transactions.ts`).
  - `lib/dashboard-data.ts`: Server-side loader for the Agent Dashboard.
  - `lib/public-data.ts`: Public website reads from Supabase with static fallback (`data/`).
  - `lib/supabase/`: `client.ts` (browser), `server.ts` (SSR/actions), `public.ts` (anon), `website-api.ts` (website form APIs). Uses `NEXT_PUBLIC_SUPABASE_URL` (base project URL, no `/rest/v1/` suffix) and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  - `lib/auth.ts`: `getCurrentProfile()`, `requireRole()`.
- **Specs**: Read the relevant doc in `docs/modules/`, `docs/ui/`, or `docs/superpowers/` before modifying a module.

## Repo Split (`Website` vs `CRM-V1`)
- `Aariz27/housus-v1-site` (`../Website`) was the standalone public website repo during UI development; `HoususMelvin/Housus-CRM-V1` (`CRM-V1`) is the unified production repo combining the public website, auth, agent dashboard, admin console, and Supabase backend.
- Note directory layout difference if porting from `Website`: `Website` uses `src/app/` and `src/components/`, whereas `CRM-V1` uses root-level `app/`, `components/`, `data/`, and `lib/`.
- Pushing to `migration` in `CRM-V1` triggers Netlify preview deploys.

## Database Migrations (`supabase/migrations/`)
- Migrations are numbered sequentially (`0001_profiles.sql` through `0050_public_agents_include_unassigned.sql`). Check `ls supabase/migrations | tail -1` before adding a new one.
- Never edit an existing migration file; fix issues with a new migration.
- Every new table must enable RLS in the same migration that creates it.
- Never apply migrations to a remote Supabase project without explicit user instruction.
- **Current remote DB state (`tjtkaujifkzdwztjdqpe`)**: Migrations `0001`–`0050` are applied, with `properties`, `profiles`, `agent_details`, and `settings` seeded.

## UI Tokens (`Website` → `CRM-V1`)
- `Website` design tokens (`paper`, `bone`, `alabaster`, `surface`, `ink`, `muted`, `line`, `taupe`, `oxblood`, `mahogany`, `onyx`, `accent`, `editorial`/`dossier` shadows, `display` font, `maxWidth.site`) and component utilities (`.container-site`, `.section`, `.eyebrow`, `.field`, `.hairline-*`, `.micro-label`, `.paper-texture`) are in `tailwind.config.ts` and `app/globals.css`.
- Keep existing `CRM-V1` tokens (`navy`, `ivory`, `sand`, `stone`, `slate`, `brick`, `sage`, `cream`) until all legacy sub-components are retired.

## Launch, Merge & Netlify Environment Variables Checklist
Before merging `migration` into `main` or launching on Netlify/Vercel, verify every variable in `.env.local.example` is set in the host's environment settings:
- **Supabase**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- **Maps**: `NEXT_PUBLIC_MAPBOX_TOKEN`.
- **SMTP / Forms**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ENQUIRY_EMAIL_TO`, `CAREERS_EMAIL_TO` (see `netlify.toml` for secrets-scan exclusions).
- **Site, Routing & SEO**:
  - `NEXT_PUBLIC_SITE_URL` (`https://housus.co`)
  - `NEXT_PUBLIC_AGENT_DASHBOARD_URL` (`/dashboard` or `https://housus.co/dashboard` — never leave `localhost:3007`)
  - `ALLOW_SEARCH_INDEXING=true` **only** on live production Netlify (keep unset/false on preview/staging deploys so crawlers don't index them).

## Verification
Before merging any branch:
1. `npx tsc --noEmit`
2. `npm run lint`
3. `npm test` (Vitest — unit tests in `tests/unit/` run offline; `tests/rls/` and `tests/flows/` hit Supabase)
4. `npm run build`

## Branching & Secrets
- Never commit `.env*` files (except `.env.local.example`), API keys, `SUPABASE_SERVICE_ROLE_KEY`, or confidential `Agent_s Info` / PII files.
- Never commit or push directly to `main`; use feature branches and PRs.
- Push every feature branch to `origin` (`git push -u origin <branch>`) so it can be pulled across machines; always check/pull `origin/<branch>` first before starting new work.
- Keep a `BRANCH_README.md` on the branch and update it on every push to that branch with 1–2 lines tracking the work being done; remove it before merging into `main` and delete the remote branch after merge.
- Keep changes scoped to the task; do not run repo-wide formatters.
