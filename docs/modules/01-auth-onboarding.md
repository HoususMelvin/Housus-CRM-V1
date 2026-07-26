# Module: Auth & Onboarding

Plan reference: Task 4. Spec reference: [design doc §Onboarding](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md#onboarding-invite-only-no-self-registration).

## Why this exists

Housus has no public signup — every agent and Team Lead account is created by someone else inviting them. This isn't just a UI choice: there's no code path that lets a stranger create a `profiles` row, because the RLS `insert` policy on `invites` only allows `team_lead` (inviting `agent` role, to their own `team_lead_id`) or `admin` (any role) to create one. An unauthenticated request has no `auth.uid()`, so it can't pass any policy.

## Supabase mechanics

- **Auth**: Supabase Auth handles password/session management (`auth.signUp`, `auth.signInWithPassword`). The *only* place `signUp` is called is the accept-invite page, gated by a valid `invites.token`.
- **Database**: `invites` table (`email`, `role`, `invited_by`, `team_lead_id` nullable, `status`, `token`). RLS: Team Lead can only insert `role='agent'` rows with `team_lead_id = auth.uid()`; Admin can insert any role/team_lead_id. On accept, the client inserts into `profiles` (and `agent_details` if role is agent/team_lead) using the invited user's own new session — the row's `id` must equal `auth.uid()`, which is only true right after that user's own signup.
- **Status semantics**: a new agent's `profiles.status` is `'active'` if invited with a `team_lead_id`, or `'unassigned'` if not (Admin invited them without picking a Team Lead yet — they land in the pool Admin resolves in the [Admin Console](04-admin-console.md)).

## User experience flow

**Team Lead recruits an agent:**
1. Team Lead opens an "Invite agent" action, enters the agent's email.
2. `POST /api/invites` creates an `invites` row with `role='agent'`, `team_lead_id = <team lead's own id>`, `status='pending'`.
3. Agent receives an email with a link containing the invite `token`.
4. Agent opens `/auth/accept-invite?token=...`, sets a password.
5. Client-side: verify invite is still `pending` → `auth.signUp` → insert `profiles` (`status='active'`, since `team_lead_id` was set) → insert `agent_details` (`team_lead_id` pre-filled) → mark invite `accepted` → redirect to `/dashboard`.
6. Agent is immediately part of the Team Lead's team, visible in [Team View](09-team-lead-reporting.md).

**Admin invites an agent without a Team Lead yet:**
1. Admin creates an invite with `role='agent'`, `team_lead_id=null`.
2. Agent accepts the same way, but `profiles.status` becomes `'unassigned'`.
3. Agent shows up in the Admin Console's "Unassigned Agents" list until an Admin assigns a Team Lead (see [Admin Console](04-admin-console.md)).

**Admin creates a Team Lead account:**
1. Admin creates an invite with `role='team_lead'`.
2. Same accept flow; `agent_details` is still created (a Team Lead can also carry their own listings/coverage) with `team_lead_id=null`.

**Returning user login:**
1. `/auth/login` — email + password → `auth.signInWithPassword` → redirect to role-appropriate landing (`/dashboard` for Agent/Team Lead, `/admin` for Admin).

## Edge cases

- Expired/already-accepted invite token → accept page silently no-ops (`invite.status !== 'pending'` guard) rather than creating a duplicate profile.
- Agent invited twice by mistake → second invite is a separate row; only the first-accepted one produces a profile (the second `signUp` would collide on email at the Auth layer).
