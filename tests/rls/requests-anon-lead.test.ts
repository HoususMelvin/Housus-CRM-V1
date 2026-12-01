import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// Regression test for requests_insert_anon_lead (0017, guard added in 0018): the WITH CHECK
// clause must reject an anon-supplied client_id, otherwise an unauthenticated caller could
// spoof a lead as belonging to an arbitrary existing client/profile uuid.
describe('requests RLS - anon lead insert', () => {
  it('rejects an anonymous insert that sets client_id to an arbitrary value', async () => {
    const client = createClient(url, anonKey);
    const { error } = await client.from('requests').insert({
      client_id: '11111111-1111-1111-1111-111111111111',
      client_name: 'Attacker',
      client_email: 'attacker@example.com',
      transaction_type: 'buy',
    });
    // WITH CHECK fails -> RLS violation error
    expect(error).not.toBeNull();
  });

  // The nonexistent property_id keeps this safe against the real table: if a guard is
  // missing, the insert fails on the foreign key (23503) instead of writing a lead.
  const missing = '11111111-1111-1111-1111-111111111111';
  it.each([
    { assigned_agent_id: missing },
    { sla_deadline: '2099-01-01T00:00:00Z' },
    { created_at: '2000-01-01T00:00:00Z' },
    { id: missing },
    { status: 'assigned' },
    { status: 'closed' },
  ])('denies an anonymous insert that sets %o', async (fields) => {
    const { error } = await createClient(url, anonKey).from('requests').insert({
      client_name: 'Attacker',
      client_email: 'attacker@example.com',
      transaction_type: 'buy',
      property_id: missing,
      ...fields,
    });
    expect(error?.code).toBe('42501');
  });

  // Note: the happy-path "anon insert succeeds" case was removed here — anon has no
  // delete policy on `requests`, so that test wrote an undeletable row into the real
  // lead-capture table on every run. Not safe to test against production data; skipped
  // rather than worked around (e.g. via a service-role cleanup key in tests).
});
