-- 0013_profiles_lock_role_status.sql used an inline correlated subquery on `profiles`
-- inside profiles' own UPDATE policy's WITH CHECK (and similarly for agent_details).
-- Postgres's RLS rewriter treats any subquery against the SAME relation from within
-- that relation's own policy as a cycle, regardless of whether it's logically safe,
-- and raises `42P17 infinite recursion detected in policy for relation "profiles"` on
-- every UPDATE attempt -- not just malicious ones. This broke ordinary self-edits.
--
-- Fix: move the "what is the current role/status/rating/..." lookup into
-- SECURITY DEFINER functions (same pattern as the existing auth_role() /
-- auth_team_lead_id()). A function call is planned separately from the outer query,
-- which breaks the direct self-reference and avoids the recursion guard.

create function auth_status() returns profile_status
language sql stable security definer set search_path = public as $$
  select status from profiles where id = auth.uid();
$$;

create function auth_agent_details_self() returns agent_details
language sql stable security definer set search_path = public as $$
  select * from agent_details where profile_id = auth.uid();
$$;

drop policy "profiles_update_self" on profiles;

create policy "profiles_update_self" on profiles for update
using (id = auth.uid())
with check (
  id = auth.uid()
  and role = auth_role()
  and status = auth_status()
);

drop policy "agent_details_update_self_or_admin" on agent_details;

create policy "agent_details_update_self_or_admin" on agent_details for update
using (profile_id = auth.uid() or auth_role() = 'admin')
with check (
  auth_role() = 'admin'
  or (
    profile_id = auth.uid()
    and rating = (auth_agent_details_self()).rating
    and assignments_count = (auth_agent_details_self()).assignments_count
    and team_lead_id = (auth_agent_details_self()).team_lead_id
  )
);
