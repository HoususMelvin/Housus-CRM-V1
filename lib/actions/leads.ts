'use server';
import { createPublicClient } from '@/lib/supabase/public';
import { validateLead, type LeadInput } from '@/lib/leads-validation';

export async function submitLead(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  const input: LeadInput = {
    name: String(formData.get('name') ?? ''),
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
  };
  const validation = validateLead(input);
  if (!validation.ok) return validation;

  const propertyId = String(formData.get('propertyId') ?? '') || null;
  const rawTransactionType = String(formData.get('transactionType') ?? 'buy').trim().toLowerCase();
  const transactionType =
    rawTransactionType === 'rent' || rawTransactionType === 'rental'
      ? 'rental'
      : rawTransactionType === 'sell' || rawTransactionType === 'valuation'
        ? 'sell'
        : rawTransactionType === 'property_management' || rawTransactionType === 'manage'
          ? 'property_management'
          : rawTransactionType === 'general' || rawTransactionType === ''
            ? null
            : 'buy';
  const message = String(formData.get('message') ?? '');
  const preferredLocation = String(formData.get('preferredLocation') ?? '') || null;
  const budgetRange = String(formData.get('budgetRange') ?? '') || null;
  const squareFt = String(formData.get('squareFt') ?? '') || null;

  const supabase = createPublicClient();
  const { error } = await supabase.from('requests').insert({
    client_name: input.name,
    client_email: input.email,
    client_phone: input.phone || null,
    property_id: propertyId,
    transaction_type: transactionType,
    status: 'pending_assignment',
    preferred_location: preferredLocation,
    budget_range: budgetRange,
    square_ft: squareFt,
    message: message.trim() || null,
  });
  if (error) return { ok: false, error: 'Something went wrong. Please try again.' };
  return { ok: true };
}
