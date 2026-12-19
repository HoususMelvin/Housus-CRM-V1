-- 0051: Allow admins to update non-admin profiles (agents, team_leads),
-- while preventing an admin from modifying another admin's role or status.
-- An admin can still update their own profile via profiles_update_self.

drop policy if exists "profiles_update_admin_non_admin" on profiles;
create policy "profiles_update_admin_non_admin" on profiles for update
using (
  auth_role() = 'admin'
  and role <> 'admin'
)
with check (
  auth_role() = 'admin'
);
