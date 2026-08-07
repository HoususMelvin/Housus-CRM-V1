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

  it('allows a valid anonymous lead insert with no client_id (the real lead-capture path)', async () => {
    const client = createClient(url, anonKey);
    const { error } = await client.from('requests').insert({
      client_name: '(TEST - safe to delete) RLS anon lead',
      client_email: 'rls-test@housus.invalid',
      transaction_type: 'buy',
    });
    expect(error).toBeNull();
  });
});
