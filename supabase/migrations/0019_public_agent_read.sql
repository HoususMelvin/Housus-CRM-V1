create policy "profiles_select_public_active_agents" on profiles for select
using (role = 'agent' and status = 'active');

create policy "agent_details_select_public_active_agents" on agent_details for select
using (
  profile_id in (select id from profiles where role = 'agent' and status = 'active')
);
