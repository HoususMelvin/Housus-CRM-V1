'use server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';

type ActionResult = { ok: true } | { ok: false; error: string };

export async function updateTransactionFinancials(
  transactionId: string,
  dealValue: number | null,
  commissionRate: number | null,
): Promise<ActionResult> {
  if (dealValue !== null && (!Number.isFinite(dealValue) || dealValue < 0)) {
    return { ok: false, error: 'Deal value must be a non-negative number.' };
  }
  if (commissionRate !== null && (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 100)) {
    return { ok: false, error: 'Commission rate must be between 0 and 100.' };
  }

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: transaction } = await supabase.from('transactions').select('agent_id').eq('id', transactionId).single();
  if (!transaction || transaction.agent_id !== user.id) return { ok: false, error: 'Not your transaction.' };

  const { error } = await supabase
    .from('transactions')
    .update({ deal_value: dealValue, commission_rate: commissionRate })
    .eq('id', transactionId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/dashboard/transactions/${transactionId}`);
  revalidatePath(`/dashboard/clients/${transactionId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function addChecklistItem(transactionId: string, name: string): Promise<ActionResult> {
  if (!name.trim()) return { ok: false, error: 'Name is required.' };

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: transaction } = await supabase
    .from('transactions')
    .select('agent_id, current_stage')
    .eq('id', transactionId)
    .single();
  if (!transaction || transaction.agent_id !== user.id) return { ok: false, error: 'Not your transaction.' };

  const { error } = await supabase.from('documents').insert({
    transaction_id: transactionId,
    stage: transaction.current_stage,
    name: name.trim(),
    status: 'pending',
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/dashboard/transactions/${transactionId}`);
  revalidatePath(`/dashboard/clients/${transactionId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function updateDocumentStatus(
  documentId: string,
  transactionId: string,
  status: 'pending' | 'verified' | 'rejected',
): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: transaction } = await supabase.from('transactions').select('agent_id').eq('id', transactionId).single();
  if (!transaction || transaction.agent_id !== user.id) return { ok: false, error: 'Not your transaction.' };

  const { error } = await supabase
    .from('documents')
    .update({ status })
    .eq('id', documentId)
    .eq('transaction_id', transactionId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/dashboard/transactions/${transactionId}`);
  revalidatePath(`/dashboard/clients/${transactionId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteChecklistItem(documentId: string, transactionId: string): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: transaction } = await supabase.from('transactions').select('agent_id').eq('id', transactionId).single();
  if (!transaction || transaction.agent_id !== user.id) return { ok: false, error: 'Not your transaction.' };

  const { error } = await supabase
    .from('documents')
    .delete()
    .eq('id', documentId)
    .eq('transaction_id', transactionId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/dashboard/transactions/${transactionId}`);
  revalidatePath(`/dashboard/clients/${transactionId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}
