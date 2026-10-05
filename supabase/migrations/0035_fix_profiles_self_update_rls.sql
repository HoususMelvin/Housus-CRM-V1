-- Same bug as 0033_fix_agent_details_self_update_rls.sql: profiles_update_self's
-- WITH CHECK called auth_status() / auth_role(), SECURITY DEFINER functions that
-- re-select from the very table being updated. That self-query returns zero rows
-- mid-UPDATE, so `role = NULL` / `status = NULL` is always false and every
-- self-edit (e.g. name/phone from the Profile page) is rejected.
--
-- Fix: enforce the locked-columns rule (role, status) with a BEFORE UPDATE
-- trigger using OLD/NEW instead of a self-referencing subquery.

drop policy "profiles_update_self" on profiles;
create policy "profiles_update_self" on profiles for update
using (id = auth.uid())
with check (id = auth.uid());

create function profiles_lock_role_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role or new.status is distinct from old.status then
    if not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
      raise exception 'role and status can only be changed by an admin';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_profiles_lock_role_status before update on profiles
for each row execute function profiles_lock_role_status();
