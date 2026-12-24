'use server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';
import { formatAppointmentTitle, parseAppointmentTitle } from '@/lib/appointment-meta';

type ActionResult = { ok: true } | { ok: false; error: string };

export async function addAppointment(
  title: string,
  type: string,
  scheduledAt: string,
  dealId?: string | null,
): Promise<ActionResult> {
  if (!title.trim() || !scheduledAt) return { ok: false, error: 'Title and time are required.' };
  if (Number.isNaN(new Date(scheduledAt).getTime())) {
    return { ok: false, error: 'Invalid appointment date or time.' };
  }

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const storedTitle = dealId ? formatAppointmentTitle(title, { dealId }) : title.trim();

  const { error } = await supabase.from('appointments').insert({
    agent_id: user.id,
    title: storedTitle,
    type,
    scheduled_at: scheduledAt,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard/calendar');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function updateAppointment(
  id: string,
  title: string,
  type: string,
  scheduledAt: string,
  dealId?: string | null,
): Promise<ActionResult> {
  if (!title.trim() || !scheduledAt) return { ok: false, error: 'Title and time are required.' };
  if (Number.isNaN(new Date(scheduledAt).getTime())) {
    return { ok: false, error: 'Invalid appointment date or time.' };
  }

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: current } = await supabase
    .from('appointments')
    .select('title')
    .eq('id', id)
    .eq('agent_id', user.id)
    .maybeSingle();

  const existingMeta = current ? parseAppointmentTitle(current.title as string) : null;
  const storedTitle =
    dealId !== undefined || existingMeta?.completed || existingMeta?.dealId
      ? formatAppointmentTitle(title, {
          completed: existingMeta?.completed ?? false,
          dealId: dealId !== undefined ? dealId : existingMeta?.dealId ?? null,
        })
      : title.trim();

  const { data: updated, error } = await supabase
    .from('appointments')
    .update({ title: storedTitle, type, scheduled_at: scheduledAt })
    .eq('id', id)
    .eq('agent_id', user.id)
    .select('id')
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!updated) return { ok: false, error: 'Appointment not found.' };

  revalidatePath('/dashboard/calendar');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function toggleAppointmentDone(id: string, completed: boolean): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: row, error: fetchErr } = await supabase
    .from('appointments')
    .select('id, title')
    .eq('id', id)
    .eq('agent_id', user.id)
    .maybeSingle();
  if (fetchErr) return { ok: false, error: fetchErr.message };
  if (!row) return { ok: false, error: 'Appointment not found.' };

  const parsed = parseAppointmentTitle(row.title as string);
  const nextTitle = formatAppointmentTitle(parsed.cleanTitle, {
    completed,
    dealId: parsed.dealId,
  });

  const { error: updErr } = await supabase
    .from('appointments')
    .update({ title: nextTitle })
    .eq('id', id)
    .eq('agent_id', user.id);
  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath('/dashboard/calendar');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteAppointment(id: string): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: deleted, error } = await supabase
    .from('appointments')
    .delete()
    .eq('id', id)
    .eq('agent_id', user.id)
    .select('id')
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!deleted) return { ok: false, error: 'Appointment not found.' };

  revalidatePath('/dashboard/calendar');
  revalidatePath('/dashboard');
  return { ok: true };
}
