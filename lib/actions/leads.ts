'use server';
import { createPublicClient } from '@/lib/supabase/public';

export type LeadInput = { name: string; email: string; phone: string };

export function validateLead(input: LeadInput): { ok: true } | { ok: false; error: string } {
  if (!input.name.trim()) return { ok: false, error: 'Name is required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return { ok: false, error: 'A valid email is required.' };
  return { ok: true };
}

export async function submitLead(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  const input: LeadInput = {
    name: String(formData.get('name') ?? ''),
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
  };
  const validation = validateLead(input);
  if (!validation.ok) return validation;

  const propertyId = String(formData.get('propertyId') ?? '') || null;
  const transactionType = String(formData.get('transactionType') ?? 'buy');
  const message = String(formData.get('message') ?? '');

  const supabase = createPublicClient();
  const { error } = await supabase.from('requests').insert({
    client_name: input.name,
    client_email: input.email,
    client_phone: input.phone || null,
    property_id: propertyId,
    transaction_type: transactionType,
    status: 'pending_assignment',
  });
  if (error) return { ok: false, error: 'Something went wrong. Please try again.' };
  void message;
  return { ok: true };
}
