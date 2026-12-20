# crm

Unified pre-deployment CRM integration branch for Netlify preview deploys and UX end-to-end testing:
- Property Pricing & Loan Calculator (`lib/loan-calculator.ts`, `components/dashboard/LoanCalculator.tsx`, `/dashboard/calculator`) connected to Supabase `properties` and `data/propertyDetails.ts` unit data (`C-CRM-12`, `C-CRM-13`).
- Automated Follow-Up Engine (`lib/follow-ups.ts`, `lib/actions/notifications.ts`, `DashboardWorkspace.tsx`) with quiet-lead prioritization, one-click follow-up logging, auto in-app `notifications` sync, and browser alert opt-in (`C-CRM-11`).
- Fixed `/auth/accept-invite` (`lib/actions/invites.ts`) so activating an invite with a password works when Supabase email confirmation is enabled (creates `auth.users`, `profiles`, and `agent_details` only on submit).
- Done: Added 62 live-Supabase CRM workflow & edge-case tests (`tests/crm/`), applied migration `0053_crm_security_and_workflow_fixes.sql` (closed role-escalation trigger bug, tightened `notes` INSERT RLS, fixed `decline_request` rotation vs `agent_details` lock, added unique `transactions.request_id` index), and fixed 21 CRM server-action/UI bugs (suspended-user lockout, General Enquiry accept + double-accept guard, commission math, settings/financials validation, Admin "Inactive" status mapping, bell "Mark all read" persistence, and `NewLeadModal` notes forwarding).
- Left (deferred to avoid live public-site changes): filtering `sold` listings in `getPublicProperties()` and including `team_lead` in `get_public_agents()`.
