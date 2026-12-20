'use server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';

type ActionResult = { ok: true } | { ok: false; error: string };

export async function addAppointment(title: string, type: string, scheduledAt: string): Promise<ActionResult> {
  if (!title.trim() || !scheduledAt) return { ok: false, error: 'Title and time are required.' };

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase.from('appointments').insert({
    agent_id: user.id,
    title: title.trim(),
    type,
    scheduled_at: scheduledAt,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard/calendar');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function updateAppointment(id: string, title: string, type: string, scheduledAt: string): Promise<ActionResult> {
  if (!title.trim() || !scheduledAt) return { ok: false, error: 'Title and time are required.' };

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: updated, error } = await supabase
    .from('appointments')
    .update({ title: title.trim(), type, scheduled_at: scheduledAt })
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
