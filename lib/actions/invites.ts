'use server';

import { createClient } from '@supabase/supabase-js';
import type { Role } from '@/lib/types';

type AcceptResult =
  | { ok: true; email: string; role: Role }
  | { ok: false; error: string };

export async function acceptInviteAccount(token: string, password: string): Promise<AcceptResult> {
  if (!token) return { ok: false, error: 'Missing invite token.' };
  if (!password || password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters.' };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return { ok: false, error: 'Server configuration error.' };
  }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const { data: invite, error: invErr } = await admin
    .from('invites')
    .select('id, email, role, team_lead_id, status')
    .eq('token', token)
    .maybeSingle();

  if (invErr || !invite) {
    return { ok: false, error: 'This invite link is invalid or has expired.' };
  }
  if (invite.status !== 'pending') {
    return { ok: false, error: 'This invite has already been used.' };
  }

  const email = String(invite.email).trim().toLowerCase();
  const role = invite.role as Role;

  const { data: existingList } = await admin.auth.admin.listUsers({ perPage: 200 });
  const existingUser = (existingList?.users ?? []).find(
    (u) => (u.email ?? '').toLowerCase() === email,
  );

  let userId = existingUser?.id;
  if (!userId) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: email },
    });
    if (createErr || !created.user) {
      return { ok: false, error: createErr?.message ?? 'Could not create account.' };
    }
    userId = created.user.id;
  } else {
    const { error: updErr } = await admin.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
    });
    if (updErr) {
      return { ok: false, error: updErr.message };
    }
  }

  const status = role === 'agent' && !invite.team_lead_id ? 'unassigned' : 'active';
  const { error: profErr } = await admin.from('profiles').upsert(
    {
      id: userId,
      role,
      name: email,
      email,
      status,
    },
    { onConflict: 'id' },
  );
  if (profErr) {
    return { ok: false, error: profErr.message };
  }

  if (role === 'agent' || role === 'team_lead') {
    await admin.from('agent_details').upsert(
      {
        profile_id: userId,
        team_lead_id: invite.team_lead_id ?? null,
      },
      { onConflict: 'profile_id' },
    );
  }

  await admin.from('invites').update({ status: 'accepted' }).eq('id', invite.id);

  return { ok: true, email, role };
}
