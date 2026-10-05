'use server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';

type ActionResult = { ok: true } | { ok: false; error: string };

export async function updateAgentDetails(field: 'coverage_areas' | 'specialties', values: string[]): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase.from('agent_details').update({ [field]: values }).eq('profile_id', user.id);
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard/profile');
  return { ok: true };
}

export async function updateProfileDetails(name: string, phone: string): Promise<ActionResult> {
  if (!name.trim()) return { ok: false, error: 'Name is required.' };

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase
    .from('profiles')
    .update({ name: name.trim(), phone: phone.trim() || null })
    .eq('id', user.id);
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard/profile');
  return { ok: true };
}
