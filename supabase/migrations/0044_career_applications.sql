-- Careers form submissions from the public website (housus.co/careers).
-- Public visitors (anon) may insert only the form fields; admins manage them in CRM.

create table career_applications (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null default '',
  phone text not null,
  email text not null,
  income text,
  team_size text,
  country text not null default 'Malaysia',
  state text not null default 'Kuala Lumpur',
  opt_in boolean not null default true,
  status text not null default 'new' check (status in ('new', 'reviewing', 'contacted', 'archived')),
  created_at timestamptz not null default now()
);

alter table career_applications enable row level security;

revoke all on career_applications from anon;
grant insert (first_name, last_name, phone, email, income, team_size, country, state, opt_in)
  on career_applications to anon;

create policy "career_applications_insert_anon" on career_applications for insert
to anon
with check (
  length(trim(first_name)) > 0
  and length(trim(phone)) > 0
  and length(trim(email)) > 0
  and status = 'new'
);

create policy "career_applications_select_admin" on career_applications for select
using (auth_role() = 'admin');

create policy "career_applications_update_admin" on career_applications for update
using (auth_role() = 'admin');
