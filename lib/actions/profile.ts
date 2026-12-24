'use server';
import { revalidatePath } from 'next/cache';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import { createServerClient } from '@/lib/supabase/server';

type ActionResult = { ok: true } | { ok: false; error: string };

async function upsertOwnAgentDetailsFallback(
  supabase: Awaited<ReturnType<typeof createServerClient>>,
  userId: string,
  patch: Record<string, unknown>,
): Promise<string | null> {
  const { data: updated, error: updErr } = await supabase
    .from('agent_details')
    .update(patch)
    .eq('profile_id', userId)
    .select('profile_id')
    .maybeSingle();
  if (updErr) return updErr.message;
  if (updated) return null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return 'Advisor details record missing and server key unavailable.';
  }
  const admin = createSupabaseAdmin(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { error: insErr } = await admin
    .from('agent_details')
    .insert({ profile_id: userId, ...patch });
  return insErr ? insErr.message : null;
}

export async function updateAgentDetails(field: 'coverage_areas' | 'specialties', values: string[]): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const errMsg = await upsertOwnAgentDetailsFallback(supabase, user.id, { [field]: values });
  if (errMsg) return { ok: false, error: errMsg };

  revalidatePath('/dashboard/profile');
  return { ok: true };
}

export async function updateProfileDetails(name: string, phone: string, renNumber?: string): Promise<ActionResult> {
  if (!name.trim()) return { ok: false, error: 'Name is required.' };

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase
    .from('profiles')
    .update({ name: name.trim(), phone: phone.trim() || null })
    .eq('id', user.id);
  if (error) return { ok: false, error: error.message };

  if (renNumber !== undefined) {
    const renErrMsg = await upsertOwnAgentDetailsFallback(supabase, user.id, {
      ren_number: renNumber.trim() || null,
    });
    if (renErrMsg) return { ok: false, error: renErrMsg };
  }

  revalidatePath('/dashboard/profile');
  revalidatePath('/agents');
  return { ok: true };
}

const ALLOWED_PHOTO_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function uploadAgentPhoto(
  formData: FormData,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Please select an image file.' };
  }
  const ext = ALLOWED_PHOTO_TYPES[file.type];
  if (!ext) {
    return { ok: false, error: 'Only JPG, PNG, or WebP images are supported.' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Photo must be 5 MB or smaller.' };
  }

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const path = `${user.id}/avatar-${Date.now()}.${ext}`;
  const { error: uploadErr } = await supabase.storage
    .from('agent-photos')
    .upload(path, file, { contentType: file.type, upsert: true });

  if (uploadErr) return { ok: false, error: uploadErr.message };

  const { data: pub } = supabase.storage.from('agent-photos').getPublicUrl(path);
  return { ok: true, url: pub.publicUrl };
}

export type AdvisorOnboardingInput = {
  name: string;
  phone: string;
  renNumber: string;
  photoUrl: string | null;
  coverageAreas: string[];
  specialties: string[];
  blurb: string;
  quote: string;
};

export async function completeAdvisorOnboarding(input: AdvisorOnboardingInput): Promise<ActionResult> {
  const name = input.name.trim();
  const phone = input.phone.trim();
  if (!name) return { ok: false, error: 'Full name is required.' };
  if (!phone) return { ok: false, error: 'Phone / WhatsApp number is required.' };

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error: profErr } = await supabase
    .from('profiles')
    .update({ name, phone })
    .eq('id', user.id);
  if (profErr) return { ok: false, error: profErr.message };

  const cleanList = (items: string[]) =>
    Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));

  const detailsUpdate: {
    ren_number: string | null;
    coverage_areas: string[];
    specialties: string[];
    blurb: string | null;
    quote: string | null;
    photo_url?: string | null;
  } = {
    ren_number: input.renNumber.trim() || null,
    coverage_areas: cleanList(input.coverageAreas),
    specialties: cleanList(input.specialties),
    blurb: input.blurb.trim() || null,
    quote: input.quote.trim() || null,
  };

  if (input.photoUrl !== null) {
    detailsUpdate.photo_url = input.photoUrl.trim() || null;
  }

  // Use UPDATE first (agent_details_insert_self was dropped in 0014, so .upsert() fails RLS).
  const { data: updatedDet, error: detErr } = await supabase
    .from('agent_details')
    .update(detailsUpdate)
    .eq('profile_id', user.id)
    .select('profile_id')
    .maybeSingle();
  if (detErr) return { ok: false, error: detErr.message };

  if (!updatedDet) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
      return { ok: false, error: 'Advisor details record missing and server key unavailable.' };
    }
    const admin = createSupabaseAdmin(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { error: insErr } = await admin
      .from('agent_details')
      .insert({ profile_id: user.id, ...detailsUpdate });
    if (insErr) return { ok: false, error: insErr.message };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/profile');
  revalidatePath('/dashboard/onboarding');
  revalidatePath('/agents');
  return { ok: true };
}
