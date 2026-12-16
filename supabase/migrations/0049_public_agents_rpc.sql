-- Public RPC for the website's /agents directory and home/about advisor grids.
-- Returns active agents plus active admins (so co-founder Melvin Teh appears),
-- only when name, phone, and agent_details.photo_url are all non-null/non-empty.
-- Never exposes email or internal CRM fields.

create or replace function public.get_public_agents()
returns table (
  id uuid,
  name text,
  phone text,
  role text,
  ren_number text,
  photo_url text,
  specialties text[],
  quote text,
  blurb text
)
language sql
security definer
set search_path = public
stable
as $$
  select
    p.id,
    p.name,
    p.phone,
    p.role::text,
    ad.ren_number,
    ad.photo_url,
    ad.specialties,
    ad.quote,
    ad.blurb
  from profiles p
  join agent_details ad on ad.profile_id = p.id
  where p.status = 'active'
    and p.role in ('agent', 'admin')
    and nullif(trim(p.name), '') is not null
    and nullif(trim(p.phone), '') is not null
    and nullif(trim(ad.photo_url), '') is not null
  order by
    case p.name
      when 'Melvin Teh' then 1
      when 'Christine Cheng' then 2
      when 'Jonathan Cheng' then 3
      else 4
    end,
    p.name asc;
$$;

revoke all on function public.get_public_agents() from public;
grant execute on function public.get_public_agents() to anon, authenticated;
