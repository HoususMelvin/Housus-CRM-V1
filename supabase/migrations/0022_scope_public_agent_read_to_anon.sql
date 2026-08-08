-- 0019's public-agent-read policies had no `to anon` clause, so they defaulted to role
-- `public` -- applying to `authenticated` as well as `anon`. Because RLS policies OR-combine,
-- any logged-in agent could read every other active agent's email/phone (profiles) and
-- rating/assignments_count/team_lead_id (agent_details) via this policy, on top of the
-- narrower visibility 0001's profiles_select_self_or_admin_or_team deliberately grants.
-- Scope both policies to anon only; authenticated users fall back to their existing policies.

drop policy "profiles_select_public_active_agents" on profiles;

create policy "profiles_select_public_active_agents" on profiles for select
to anon
using (role = 'agent' and status = 'active');

drop policy "agent_details_select_public_active_agents" on agent_details;

create policy "agent_details_select_public_active_agents" on agent_details for select
to anon
using (is_public_active_agent(profile_id));
