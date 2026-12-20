'use server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';

type ActionResult = { ok: true } | { ok: false; error: string };

export async function acceptRequest(requestId: string): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: request } = await supabase.from('requests').select('*').eq('id', requestId).single();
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

  const { error: insertError } = await supabase.from('transactions').insert({
    request_id: requestId,
    agent_id: user.id,
    client_id: request.client_id,
    type: request.transaction_type ?? 'buy',
    current_stage: 'New Request',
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

  revalidatePath('/dashboard/requests');
  revalidatePath('/dashboard/pipeline');
  return { ok: true };
}

export async function declineRequest(requestId: string): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase.rpc('decline_request', { p_request_id: requestId });
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard/requests');
  return { ok: true };
}
