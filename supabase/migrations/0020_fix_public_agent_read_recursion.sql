-- 0019 added `agent_details_select_public_active_agents` with a raw subquery into `profiles`.
-- `profiles_select_self_or_admin_or_team` (0001) already has a raw subquery into `agent_details`.
-- Together those two form a 2-table policy cycle: evaluating profiles' SELECT policies runs
-- the agent_details subquery, which runs agent_details' SELECT policies, which runs the
-- profiles subquery again, forever -> `42P17 infinite recursion detected in policy for
-- relation "profiles"` on ANY select against profiles or agent_details, any role.
--
-- Same fix as 0015: move the cross-table lookup into a SECURITY DEFINER function so it's
-- planned separately and breaks the cycle.

create function is_public_active_agent(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles where id = pid and role = 'agent' and status = 'active'
  );
$$;

drop policy "agent_details_select_public_active_agents" on agent_details;

create policy "agent_details_select_public_active_agents" on agent_details for select
using (is_public_active_agent(profile_id));
