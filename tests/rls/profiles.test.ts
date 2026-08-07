import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// profiles_select_public_active_agents (0019) lets an anon client read active agents'
// profile rows; it must never see any other profile. This asserts the real invariant --
// every row an anon client can see must be an active agent -- rather than assuming the
// table has no matching rows, which only held by coincidence before 0019.
describe('profiles RLS', () => {
  it('only ever returns active-agent rows to an anonymous client', async () => {
    const client = createClient(url, anonKey);
    // 0021 grants anon column-level select only on this explicit list (not '*') --
    // select the granted columns rather than everything.
    const { data, error } = await client.from('profiles').select('id, name, bio, years_active, role, status');
    expect(error).toBeNull();
    for (const row of data ?? []) {
      expect(row.role).toBe('agent');
      expect(row.status).toBe('active');
    }
  });
});
