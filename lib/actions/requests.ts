'use server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';

type ActionResult = { ok: true } | { ok: false; error: string };

export async function acceptRequest(requestId: string): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: request } = await supabase
    .from('requests')
    .select('*, properties(title, price)')
    .eq('id', requestId)
    .single();
  if (!request || request.assigned_agent_id !== user.id) return { ok: false, error: 'Not assigned to you.' };
  if (request.status !== 'assigned') return { ok: false, error: 'This request has already been processed.' };

  const { data: claimed, error: updateError } = await supabase
    .from('requests')
    .update({ status: 'selected' })
    .eq('id', requestId)
    .eq('assigned_agent_id', user.id)
    .eq('status', 'assigned')
    .select('id')
    .maybeSingle();
  if (updateError) return { ok: false, error: updateError.message };
  if (!claimed) return { ok: false, error: 'This request has already been processed.' };

  const prop = request.properties as unknown as { title?: string | null; price?: number | null } | null;
  const interest = prop?.title ?? (request.preferred_location as string | null) ?? null;
  const dealValue = prop?.price != null && Number(prop.price) > 0 ? Number(prop.price) : null;

  const { error: insertError } = await supabase.from('transactions').insert({
    request_id: requestId,
    agent_id: user.id,
    client_id: request.client_id,
    type: request.transaction_type ?? 'buy',
    current_stage: 'New Lead',
    client_name: (request.client_name as string | null) ?? null,
    client_phone: (request.client_phone as string | null) ?? null,
    client_email: (request.client_email as string | null) ?? null,
    client_interest: interest,
    ...(dealValue ? { deal_value: dealValue } : {}),
  });
  if (insertError) {
    // Roll back status if transaction creation failed so the request isn't orphaned in 'selected'
    await supabase
      .from('requests')
      .update({ status: 'assigned' })
      .eq('id', requestId)
      .eq('assigned_agent_id', user.id);
    return { ok: false, error: insertError.message };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/requests');
  revalidatePath('/dashboard/pipeline');
  revalidatePath('/dashboard/clients');
  return { ok: true };
}

export async function declineRequest(requestId: string): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase.rpc('decline_request', { p_request_id: requestId });
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/requests');
  return { ok: true };
}
