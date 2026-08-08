-- supabase/migrations/0024_public_site_fidelity.sql

alter table properties
  add column tenure text,
  add column developer text,
  add column completion_stage text,
  add column maintenance_fee numeric,
  add column unit_types jsonb,
  add column amenities text[] not null default '{}',
  add column nearest_transit text,
  add column rental_yield numeric,
  add column highlight text;

grant select (tenure, developer, completion_stage, maintenance_fee, unit_types,
              amenities, nearest_transit, rental_yield, highlight) on properties to anon;

alter table agent_details
  add column quote text,
  add column blurb text;

alter table agent_reviews
  add column client_area text;
