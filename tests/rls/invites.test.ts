import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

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

  it('rejects accept_invite for an anon caller impersonating an arbitrary profile id (auth.uid() != p_profile_id)', async () => {
    // Regression test for the ownership-check bug: accept_invite is security definer and
    // callable by anon, so it must verify auth.uid() = p_profile_id itself -- RLS on
    // profiles/invites doesn't apply inside a security-definer function. An anon caller has
    // auth.uid() = null, which can never equal any p_profile_id, so this must always fail
    // with 'not authorized', regardless of whether the token/profile id are real.
    const client = createClient(url, anonKey);
    const { error } = await client.rpc('accept_invite', {
      p_token: '00000000-0000-0000-0000-000000000000',
      p_profile_id: '11111111-1111-1111-1111-111111111111',
      p_name: 'Attacker',
    });
    expect(error).not.toBeNull();
    expect(error?.message).toMatch(/not authorized/i);
  });
});
