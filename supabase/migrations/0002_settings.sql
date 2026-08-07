create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table settings enable row level security;

create policy "settings_select_any_authenticated" on settings for select
using (auth.role() = 'authenticated');

create policy "settings_all_admin" on settings for all
using (auth_role() = 'admin') with check (auth_role() = 'admin');

insert into settings (key, value) values
  ('sla_hours', '2'),
  ('rating_blend_pct', '0.5'),
  ('new_agent_grace_count', '5');
