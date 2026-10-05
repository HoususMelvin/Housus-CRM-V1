-- agent_details_lock_fields() blocks changes to rating/assignments_count/team_lead_id
-- unless auth_role() = 'admin'. But assign_request_on_insert's assignments_count
-- bump runs with no interactive user session (auth.uid() is null for both
-- anonymous public-site submissions and trusted backend/trigger contexts), so
-- auth_role() is also null there -- indistinguishable from "a non-admin is
-- trying to edit this", so the trigger blocked the legitimate auto-assign
-- update too. Only enforce the lock when there's an actual authenticated,
-- non-admin actor; a null auth.uid() means no interactive user is doing this.

create or replace function agent_details_lock_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and auth_role() is distinct from 'admin' then
    if new.rating is distinct from old.rating
       or new.assignments_count is distinct from old.assignments_count
       or new.team_lead_id is distinct from old.team_lead_id then
      raise exception 'rating, assignments_count, and team_lead_id can only be changed by an admin';
    end if;
  end if;
  return new;
end;
$$;
