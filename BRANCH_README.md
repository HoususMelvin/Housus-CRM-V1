# crm

Unified pre-deployment CRM integration branch for Netlify preview deploys and UX end-to-end testing:
- Property Pricing & Loan Calculator (`lib/loan-calculator.ts`, `components/dashboard/LoanCalculator.tsx`, `/dashboard/calculator`) connected to Supabase `properties` and `data/propertyDetails.ts` unit data (`C-CRM-12`, `C-CRM-13`).
- Automated Follow-Up Engine (`lib/follow-ups.ts`, `lib/actions/notifications.ts`, `DashboardWorkspace.tsx`) with quiet-lead prioritization, one-click follow-up logging, auto in-app `notifications` sync, and browser alert opt-in (`C-CRM-11`).
- Fixed `/auth/accept-invite` (`lib/actions/invites.ts`) so activating an invite with a password works when Supabase email confirmation is enabled (creates `auth.users`, `profiles`, and `agent_details` only on submit).
