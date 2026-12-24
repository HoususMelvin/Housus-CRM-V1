'use server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';
import { canAdvance, PIPELINE_STAGES } from '@/lib/pipeline';

type ActionResult = { ok: true } | { ok: false; error: string };

const TRANSACTION_TYPES = ['buy', 'sell', 'rental', 'property_management'];

// Temperature is derived elsewhere from last_contacted_at recency (see lib/lead-temperature.ts),
// so "setting" it on a manually-added client means backdating last_contacted_at to match.
function temperatureToLastContacted(temp: string | undefined): string {
  const days = temp === 'warm' ? 15 : temp === 'cold' ? 45 : 0;
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

type ManualClientInput = {
  name: string;
  phone?: string;
  email?: string;
  type?: string;
  interest?: string;
  stage?: string;
  temperature?: string;
  dealValue?: number;
  note?: string;
};

function normalizeManualClient(input: ManualClientInput, agentId: string) {
  return {
    agent_id: agentId,
    request_id: null,
    type: TRANSACTION_TYPES.includes(input.type ?? '') ? input.type : 'buy',
    current_stage: (PIPELINE_STAGES as readonly string[]).includes(input.stage ?? '') ? input.stage : PIPELINE_STAGES[0],
    last_contacted_at: temperatureToLastContacted(input.temperature),
    client_name: input.name.trim(),
    client_phone: input.phone?.trim() || null,
    client_email: input.email?.trim() || null,
    client_interest: input.interest?.trim() || null,
    ...(typeof input.dealValue === 'number' && input.dealValue > 0 ? { deal_value: input.dealValue } : {}),
  };
}

export async function addManualClient(input: ManualClientInput): Promise<ActionResult> {
  if (!input.name.trim()) return { ok: false, error: 'Name is required.' };

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const payload = normalizeManualClient(input, user.id);
  const { data: inserted, error } = await supabase
    .from('transactions')
    .insert(payload)
    .select('id')
    .single();
  if (error) return { ok: false, error: error.message };

  if (inserted?.id && input.note?.trim()) {
    await supabase.from('notes').insert({
      transaction_id: inserted.id,
      author_id: user.id,
      body: input.note.trim(),
    });
    // trg_touch_last_contacted sets last_contacted_at = now() on note insert;
    // preserve the requested backdated timestamp for warm/cold manual imports.
    if (input.temperature === 'warm' || input.temperature === 'cold') {
      await supabase
        .from('transactions')
        .update({ last_contacted_at: payload.last_contacted_at })
        .eq('id', inserted.id)
        .eq('agent_id', user.id);
    }
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/clients');
  revalidatePath('/dashboard/pipeline');
  return { ok: true };
}

export async function addManualClientsBulk(rows: ManualClientInput[]): Promise<ActionResult & { count?: number }> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const valid = rows.filter((r) => r.name?.trim());
  if (valid.length === 0) return { ok: false, error: 'No rows with a name column were found.' };

  const { error } = await supabase.from('transactions').insert(valid.map((r) => normalizeManualClient(r, user.id)));
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/clients');
  revalidatePath('/dashboard/pipeline');
  return { ok: true, count: valid.length };
}

export async function deleteManualClient(transactionId: string): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: deleted, error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', transactionId)
    .eq('agent_id', user.id)
    .select('id')
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!deleted) return { ok: false, error: 'Client not found or cannot be deleted.' };

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/clients');
  revalidatePath('/dashboard/pipeline');
  return { ok: true };
}

export async function advanceStage(transactionId: string, toStage: string): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: transaction } = await supabase
    .from('transactions')
    .select('current_stage, agent_id, is_dead')
    .eq('id', transactionId)
    .single();
  if (!transaction || transaction.agent_id !== user.id) return { ok: false, error: 'Not your client.' };
  if (transaction.is_dead) return { ok: false, error: 'Cannot advance a closed/dead deal.' };
  if (!canAdvance(transaction.current_stage, toStage)) return { ok: false, error: 'Cannot skip or reverse stages.' };

  const { error } = await supabase.from('transactions').update({ current_stage: toStage }).eq('id', transactionId);
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/pipeline');
  revalidatePath('/dashboard/clients');
  revalidatePath(`/dashboard/clients/${transactionId}`);
  revalidatePath(`/dashboard/transactions/${transactionId}`);
  return { ok: true };
}

export async function setTransactionArchived(transactionId: string, archived: boolean): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: updated, error } = await supabase
    .from('transactions')
    .update({ is_dead: archived })
    .eq('id', transactionId)
    .eq('agent_id', user.id)
    .select('id')
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!updated) return { ok: false, error: 'Deal not found.' };

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/pipeline');
  revalidatePath('/dashboard/clients');
  revalidatePath(`/dashboard/clients/${transactionId}`);
  revalidatePath(`/dashboard/transactions/${transactionId}`);
  return { ok: true };
}

const LEAD_QUALITIES = ['good', 'bad', 'unsure'];

export async function updateLeadQuality(transactionId: string, quality: string): Promise<ActionResult> {
  if (!LEAD_QUALITIES.includes(quality)) return { ok: false, error: 'Invalid lead quality.' };

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: updated, error } = await supabase
    .from('transactions')
    .update({ lead_quality: quality })
    .eq('id', transactionId)
    .eq('agent_id', user.id)
    .select('id')
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!updated) return { ok: false, error: 'Client not found.' };

  revalidatePath('/dashboard');
  revalidatePath(`/dashboard/clients/${transactionId}`);
  revalidatePath('/dashboard/clients');
  return { ok: true };
}

export async function addNote(transactionId: string, body: string): Promise<ActionResult> {
  const trimmed = body.trim();
  if (!trimmed) return { ok: false, error: 'Note cannot be empty.' };

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { data: transaction } = await supabase
    .from('transactions')
    .select('id')
    .eq('id', transactionId)
    .maybeSingle();
  if (!transaction) return { ok: false, error: 'Transaction not found.' };

  const { error } = await supabase.from('notes').insert({ transaction_id: transactionId, author_id: user.id, body: trimmed });
  if (error) return { ok: false, error: error.message };

  revalidatePath('/dashboard');
  revalidatePath(`/dashboard/clients/${transactionId}`);
  revalidatePath(`/dashboard/transactions/${transactionId}`);
  return { ok: true };
}
