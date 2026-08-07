drop policy "profiles_update_self" on profiles;

create policy "profiles_update_self" on profiles for update
using (id = auth.uid())
with check (
  id = auth.uid()
  and role = (select role from profiles where id = auth.uid())
  and status = (select status from profiles where id = auth.uid())
);

drop policy "agent_details_update_self_or_admin" on agent_details;

create policy "agent_details_update_self_or_admin" on agent_details for update
using (profile_id = auth.uid() or auth_role() = 'admin')
with check (
  auth_role() = 'admin'
  or (
    profile_id = auth.uid()
    and rating = (select rating from agent_details where profile_id = auth.uid())
    and assignments_count = (select assignments_count from agent_details where profile_id = auth.uid())
    and team_lead_id = (select team_lead_id from agent_details where profile_id = auth.uid())
  )
);
