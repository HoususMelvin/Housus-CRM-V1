# Module: Admin Console

Plan reference: Task 18. Spec reference: [design doc §Admin capabilities](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md#core-flows).

## Why this exists

Admin is the escape hatch for everything the automated system (auto-assign, SLA reassignment) can't resolve on its own: agents with no Team Lead yet, exclusive-listing appointment letters that need a human to check the PDF, and the three tunable settings. It's deliberately a small console, not a general-purpose CRUD UI — three concerns, three pages.

## Supabase mechanics

- **`app/admin/agents`** — reads `profiles` where `status='unassigned' and role='agent'`, and separately all `team_lead` profiles for the assignment dropdown.
- **`POST /api/admin/assign-team-lead`** — updates `agent_details.team_lead_id` and flips `profiles.status` to `'active'`. Protected by the same RLS as Task 2's "admin manages agent_details" policy — the route itself does no extra role check because the database is the actual gate.
- **`app/admin/listings`** — reads `properties` where `verification_status='pending' and is_exclusive=true`.
- **`POST /api/admin/verify-listing`** — on `decision='verified'`, sets `exclusive_agent_id = listed_by_agent_id` (locking the exclusive routing described in [Exclusive Listings](10-exclusive-listings.md)); on `'rejected'`, clears it.
- **`app/admin/settings`** — see [Settings](03-settings.md), same page family.

## User experience flow

**Resolving an unassigned agent:**
1. Admin opens `/admin/agents`, sees a list of agents whose account exists but has no Team Lead.
2. Admin picks a Team Lead from a dropdown next to the agent's name.
3. On select, `assign-team-lead` fires immediately (no separate "save" button) — agent moves off the unassigned list, `profiles.status` becomes `active`, agent now shows up in that Team Lead's [Team View](09-team-lead-reporting.md).

**Verifying an exclusive listing:**
1. Admin opens `/admin/listings`, sees pending exclusive listings with a link to the uploaded appointment letter (Supabase Storage).
2. Admin opens the letter, confirms it's legitimate.
3. Admin clicks Verify → `verification_status='verified'`, `exclusive_agent_id` locked to the listing agent — this property now routes exclusively to that agent for both auto-assign and client-reject flows (see [Exclusive Listings](10-exclusive-listings.md)).
4. Or clicks Reject → `verification_status='rejected'`, listing stays non-exclusive (still visible as a regular listing, just not "Endorsed").

**Tuning settings:** see [Settings](03-settings.md).

## Edge cases

- Admin overrides an already-verified exclusive listing (reassign `exclusive_agent_id` or unset `is_exclusive`) for extenuating circumstances — this is allowed (Admin's `update` policy on `properties` has no status guard, unlike the listing agent's own edit policy which is locked to `pending`). Every such override should be written to `activity_log` for auditability (per spec — not yet wired as an explicit trigger, worth confirming before this ships).
