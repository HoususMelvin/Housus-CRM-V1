-- Row-level policies on profiles/properties (0017, 0019) scope rows for the anon
-- role but not columns. Postgres column privileges close that gap: anon can only
-- select the columns the public site actually renders, never PII or internal
-- deal-flow fields (properties.appointment_letter_ref/exclusive_agent_id/
-- is_exclusive/listed_by_agent_id beyond id lookup, profiles.email/phone).
revoke select on profiles from anon;
grant select (id, name, bio, years_active, role, status) on profiles to anon;

revoke select on properties from anon;
grant select (id, title, description, area, price, price_max, size,
              bedrooms, bathrooms, photos, listing_category, is_featured,
              listed_by_agent_id, created_at, verification_status) on properties to anon;
