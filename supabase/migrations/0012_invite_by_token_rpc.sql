drop policy "invites_select_by_token_anon" on invites;

create function invite_by_token(p_token uuid)
returns table (id uuid, email text, role user_role, team_lead_id uuid, status invite_status)
language sql stable security definer set search_path = public as $$
  select id, email, role, team_lead_id, status from invites where token = p_token;
$$;
