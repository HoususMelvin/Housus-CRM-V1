create or replace function accept_invite(p_token uuid, p_profile_id uuid, p_name text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_invite invites%rowtype;
begin
  if auth.uid() is null or auth.uid() <> p_profile_id then
    raise exception 'not authorized';
  end if;

  select * into v_invite from invites where token = p_token and status = 'pending';
  if not found then
    raise exception 'invite not found or already used';
  end if;

  insert into profiles (id, role, name, email, status)
  values (
    p_profile_id, v_invite.role, p_name, v_invite.email,
    case when v_invite.role = 'agent' and v_invite.team_lead_id is null then 'unassigned' else 'active' end
  );

  if v_invite.role = 'agent' then
    insert into agent_details (profile_id, team_lead_id) values (p_profile_id, v_invite.team_lead_id);
  end if;

  update invites set status = 'accepted' where id = v_invite.id;
end;
$$;
