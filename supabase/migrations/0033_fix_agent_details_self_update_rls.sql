-- agent_details_update_self_or_admin's WITH CHECK called auth_agent_details_self(),
-- a SECURITY DEFINER function that re-selects the same row being updated. Postgres
-- silently returns zero rows for that self-query while the row is locked by the
-- in-progress UPDATE, so `rating = (auth_agent_details_self()).rating` (etc.)
-- evaluates to `rating = NULL` -- always false. Every agent self-edit, including
-- no-op ones, was rejected with "new row violates row-level security policy".
--
-- Fix: enforce the locked-columns rule with a BEFORE UPDATE trigger using OLD/NEW,
-- which Postgres provides directly without a self-referencing query.

drop policy "agent_details_update_self_or_admin" on agent_details;
create policy "agent_details_update_self_or_admin" on agent_details for update
using (profile_id = auth.uid() or auth_role() = 'admin')
with check (profile_id = auth.uid() or auth_role() = 'admin');

create function agent_details_lock_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth_role() is distinct from 'admin' then
    if new.rating is distinct from old.rating
       or new.assignments_count is distinct from old.assignments_count
       or new.team_lead_id is distinct from old.team_lead_id then
      raise exception 'rating, assignments_count, and team_lead_id can only be changed by an admin';
    end if;
  end if;
  return new;
end;
$$;

create trigger agent_details_lock_fields before update on agent_details
for each row execute function agent_details_lock_fields();
