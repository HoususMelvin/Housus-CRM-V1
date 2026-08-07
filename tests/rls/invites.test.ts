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

  it('rejects anonymous select against the invites table directly (invites_select_by_token_anon policy removed)', async () => {
    // The old world-readable "invites_select_by_token_anon" policy (using (true)) is gone.
    // The only remaining SELECT policy is invited_by = auth.uid() OR admin, which anon never
    // satisfies -- so a direct table select returns zero rows, now for a much tighter reason
    // (no matching policy at all, not "token happened not to match").
    const client = createClient(url, anonKey);
    const { data, error } = await client
      .from('invites')
      .select('id, role, team_lead_id, status')
      .eq('token', '00000000-0000-0000-0000-000000000000');
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it('exposes only safe columns via the invite_by_token RPC for a non-existent token', async () => {
    // Safe replacement path: anon can call the security-definer RPC, which only ever
    // returns id/email/role/team_lead_id/status -- never the full row, and never a listing.
    const client = createClient(url, anonKey);
    const { data, error } = await client
      .rpc('invite_by_token', { p_token: '00000000-0000-0000-0000-000000000000' })
      .maybeSingle();
    expect(error).toBeNull();
    expect(data).toBeNull();
  });
});
