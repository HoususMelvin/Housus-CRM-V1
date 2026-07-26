# Housus — Module Overview

Source of truth for scope: [design spec](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md) and [implementation plan](../superpowers/plans/2026-07-25-agent-dashboard-foundation.md). This directory breaks that plan into one doc per module, with the "why," the Supabase mechanics, and the user-facing flow for each.

## Backend: Supabase throughout

Every module below is built on the same three Supabase primitives — there is no separate backend:

- **Auth** — `auth.users` (Supabase Auth) is the identity table. `public.profiles.id` is a 1:1 FK to `auth.users.id`. No app ever calls `auth.signUp` from an open form — accounts are created only via the invite-accept flow (see [01-auth-onboarding.md](01-auth-onboarding.md)).
- **Database (Postgres + RLS)** — every table has `row level security` enabled from the migration that creates it. Authorization is enforced at the database layer via policies keyed on `auth.uid()`, `auth_role()`, and `auth_team_lead_id()` — **not** by app-code `if` checks. A missing check in a React component cannot leak another team's data, because the query itself would return zero rows.
- **Storage + Edge Functions** — Supabase Storage holds appointment letters and transaction documents (RLS-gated the same way as tables). Supabase Edge Functions run scheduled Postgres RPCs (SLA reassignment cron) — no separate job runner.

## Module map

| Module | Role(s) | Doc |
|---|---|---|
| Auth & Onboarding | All | [01-auth-onboarding.md](01-auth-onboarding.md) |
| Roles & Permissions (RLS) | All | [02-roles-permissions.md](02-roles-permissions.md) |
| Settings | Admin | [03-settings.md](03-settings.md) |
| Admin Console | Admin | [04-admin-console.md](04-admin-console.md) |
| Pipeline | Agent | [05-pipeline.md](05-pipeline.md) |
| Incoming Requests + Auto-Assign/SLA | Agent, system | [06-incoming-requests-autoassign-sla.md](06-incoming-requests-autoassign-sla.md) |
| Client Record + Lead Temperature | Agent | [07-client-record-lead-temperature.md](07-client-record-lead-temperature.md) |
| Agent Profile | Agent | [08-agent-profile.md](08-agent-profile.md) |
| Team Lead — Team View & Reporting | Team Lead | [09-team-lead-reporting.md](09-team-lead-reporting.md) |
| Exclusive Listings | Agent, Admin | [10-exclusive-listings.md](10-exclusive-listings.md) |

## Roles recap

- **Agent** — works assigned leads, manages own pipeline/clients, edits own coverage/specialties.
- **Team Lead** — owns 1..N agents (`agent_details.team_lead_id`), approves applications, views team reporting.
- **Admin (Ops)** — full cross-team visibility, manages settings, verifies exclusive listings, assigns unassigned agents to Team Leads.

## Explicitly out of scope (this build)

Client App (mobile discovery/onboarding/agent-selection/tracker), WhatsApp lead intake, localization. The schema is shaped so the Client App can plug into the same `requests`/`transactions` tables later without migration.
