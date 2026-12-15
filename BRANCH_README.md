# migration

Ported `Website` public pages, components, API routes, and assets into `CRM-V1`, wired agents (with `ren_number`), reviews, property-agent lookup, and enquiry `property_id` to Supabase (with static fallbacks), and added `ren_number` editing to `/dashboard/profile`.
Added a `Select a Topic` dropdown (buying, selling/free valuation, renting, property management, general) to the contact form with auto-selection from the service cards.
Shortened advisor display names in `data/agents.ts` (`Sheena Monterio`, `Daphne Poh`).
