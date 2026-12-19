# feat/workspace-calculator-followups

- Added Property Pricing & Loan Calculator (`lib/loan-calculator.ts`, `components/dashboard/LoanCalculator.tsx`, `/dashboard/calculator`) connected to Supabase `properties` and `data/propertyDetails.ts` unit floor plans (`C-CRM-12`, `C-CRM-13`).
- Upgraded Automated Follow-Up Engine (`lib/follow-ups.ts`, `lib/actions/notifications.ts`, `DashboardWorkspace.tsx`) with quiet-lead prioritization, one-click follow-up logging, automatic in-app `notifications` sync, and browser alert opt-in (`C-CRM-11`).
