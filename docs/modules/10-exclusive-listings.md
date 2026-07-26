# Module: Exclusive Listings

Plan reference: Tasks 5, 18 (and referenced in Task 9's auto-assign). Spec reference: [design doc §Exclusive listings](../superpowers/specs/2026-07-25-agent-dashboard-foundation-design.md#core-flows).

## Why this exists

Some listings come with a real-world exclusive mandate (an appointment letter naming one agent) — Housus's matching engine needs to respect that legal reality instead of scoring and reassigning the listing like any other property. This module is the verification gate plus the routing override that makes exclusivity binding everywhere requests touch that property.

## Supabase mechanics

- **`properties`** fields: `is_exclusive` (agent-declared at listing time), `verification_status` (`pending`/`verified`/`rejected`), `appointment_letter_ref` (Supabase Storage path), `exclusive_agent_id` (locked only on verification, not at listing time).
- **RLS**: agent can insert their own listing and edit it *only while pending* (`listed_by_agent_id = auth.uid() and verification_status = 'pending'`) — once Admin verifies or rejects it, the listing agent loses edit rights; only Admin's `update` policy still applies.
- **Routing override**: `pick_agent_for_request()` (Task 9) checks `is_exclusive and verification_status = 'verified'` **before** running any eligibility/scoring query — if true, it returns `exclusive_agent_id` directly, full stop. This same short-circuit is what `reassign_expired_requests()` and the agent's decline path would also need to respect (worth confirming the SLA-reassignment function checks this too before reassigning an exclusive property's request to someone else — see the note in [Incoming Requests](06-incoming-requests-autoassign-sla.md)).
- **Admin verification**: `POST /api/admin/verify-listing` — `verified` sets `exclusive_agent_id = listed_by_agent_id`; `rejected` clears it, leaving the property as a normal (non-exclusive) listing.

## User experience flow

1. Agent creates a property listing, marks `is_exclusive=true`, uploads the appointment letter to Storage, sets `appointment_letter_ref`.
2. Listing sits at `verification_status='pending'` — visible to everyone as a normal listing, but not yet routing exclusively.
3. Admin opens `/admin/listings`, sees it in the pending-verification queue, opens the letter link.
4. Admin clicks **Verify** → `exclusive_agent_id` locks to the listing agent. From this point, any client request tied to this property is routed solely to that agent — no other agent can apply for it even through the normal client-reject/applications-open flow.
5. Or Admin clicks **Reject** → listing continues as a normal (non-exclusive) property, open to standard auto-assign scoring like any other.
6. Admin can later override a verified listing (reassign `exclusive_agent_id` or unset `is_exclusive`) for extenuating circumstances — this write goes through Admin's unrestricted `update` policy and should be logged to `activity_log` for audit.

## Edge cases

- A request against a *pending* exclusive listing is **not** yet locked — it's scored normally until Admin verifies, since `pick_agent_for_request`'s short-circuit requires `verification_status = 'verified'`. An agent shouldn't expect exclusivity to be enforced before Admin has actually checked the paperwork.
- If `exclusive_agent_id` is verified but that agent later gets suspended, the request would still route to them via the short-circuit — this is a gap worth closing (Admin override path exists for exactly this, but it's a manual step, not automatic on suspension).
