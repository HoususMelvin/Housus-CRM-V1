'use server';

import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';
import type { Role } from '@/lib/types';

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

async function requireAdmin() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase: null, user: null, error: 'Not signed in.' };

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return { supabase: null, user: null, error: 'Admin access required.' };

  return { supabase, user, error: null };
}

export async function createInvite(email: string, role: Role): Promise<ActionResult<{ token?: string }>> {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  const { supabase, user, error } = await requireAdmin();
  if (!supabase || !user) return { ok: false, error: error ?? 'Unauthorized.' };

  const { data, error: insErr } = await supabase
    .from('invites')
    .insert({ email: trimmed, role, invited_by: user.id })
    .select('token')
    .single();
  if (insErr) return { ok: false, error: insErr.message };

  revalidatePath('/admin/agents');
  return { ok: true, token: data.token as string };
}

export async function updateAgentRoleOrStatus(
  profileId: string,
  role: Role,
  status: 'active' | 'unassigned' | 'inactive',
): Promise<ActionResult> {
  const { supabase, user, error } = await requireAdmin();
  if (!supabase || !user) return { ok: false, error: error ?? 'Unauthorized.' };

  const { data: target, error: targetErr } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', profileId)
    .maybeSingle();

  if (targetErr) return { ok: false, error: targetErr.message };
  if (!target) return { ok: false, error: 'Advisor profile not found.' };

  if (target.role === 'admin' && target.id !== user.id) {
    return { ok: false, error: 'Admins cannot change another admin’s role or status.' };
  }

  const { data: updated, error: updErr } = await supabase
    .from('profiles')
    .update({ role, status })
    .eq('id', profileId)
    .select('id')
    .maybeSingle();

  if (updErr) return { ok: false, error: updErr.message };
  if (!updated) return { ok: false, error: 'Unable to update this profile.' };

  revalidatePath('/admin/agents');
  revalidatePath('/agents');
  return { ok: true };
}

export async function assignPendingRequest(requestId: string, agentId: string): Promise<ActionResult> {
  if (!agentId) return { ok: false, error: 'Select an active agent.' };
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? 'Unauthorized.' };

  const { data: setting } = await supabase.from('settings').select('value').eq('key', 'sla_hours').maybeSingle();
  const slaHours = Number(setting?.value ?? 2);
  const deadline = new Date(Date.now() + (Number.isFinite(slaHours) ? slaHours : 2) * 3600_000).toISOString();

  const { error: updErr } = await supabase
    .from('requests')
    .update({ assigned_agent_id: agentId, status: 'assigned', sla_deadline: deadline })
    .eq('id', requestId);
  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath('/admin/leads');
  return { ok: true };
}

export async function updateCareerApplicationStatus(
  applicationId: string,
  status: 'new' | 'reviewing' | 'contacted' | 'archived',
): Promise<ActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? 'Unauthorized.' };

  const { error: updErr } = await supabase
    .from('career_applications')
    .update({ status })
    .eq('id', applicationId);
  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath('/admin/leads');
  return { ok: true };
}

export async function updatePropertyAdmin(
  propertyId: string,
  input: {
    verification_status: 'pending' | 'verified' | 'rejected';
    status: 'available' | 'reserved' | 'sold';
    is_exclusive: boolean;
    exclusive_agent_id: string | null;
  },
): Promise<ActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? 'Unauthorized.' };

  const { error: updErr } = await supabase
    .from('properties')
    .update({
      verification_status: input.verification_status,
      status: input.status,
      is_exclusive: input.is_exclusive,
      exclusive_agent_id: input.is_exclusive ? input.exclusive_agent_id : null,
    })
    .eq('id', propertyId);
  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath('/admin/listings');
  revalidatePath('/properties');
  return { ok: true };
}

export async function updateSetting(key: string, value: string): Promise<ActionResult> {
  const trimmed = value.trim();
  if (!trimmed) return { ok: false, error: 'Value cannot be empty.' };
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? 'Unauthorized.' };

  let parsed: unknown = trimmed;
  if (!Number.isNaN(Number(trimmed))) parsed = Number(trimmed);

  const { error: updErr } = await supabase
    .from('settings')
    .upsert({ key, value: parsed, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath('/admin/settings');
  return { ok: true };
}
