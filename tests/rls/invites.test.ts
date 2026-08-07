import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

describe('invites RLS', () => {
  it('rejects anonymous insert', async () => {
    const client = createClient(url, anonKey);
    const { error } = await client.from('invites').insert({
      email: 'nobody@example.com',
      role: 'agent',
      invited_by: '00000000-0000-0000-0000-000000000000',
    });
    // no insert policy matches an unauthenticated user -> RLS violation error
    expect(error).not.toBeNull();
  });

  it('allows anonymous select by token, empty when no match (public token-lookup policy)', async () => {
    const client = createClient(url, anonKey);
    const { data, error } = await client
      .from('invites')
      .select('id, role, team_lead_id, status')
      .eq('token', '00000000-0000-0000-0000-000000000000');
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
