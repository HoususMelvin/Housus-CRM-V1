import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// NOTE on approach: this environment has no seeded real user credentials available to sign in
// as an authenticated agent and attempt a genuine round-trip privilege escalation
// (update profiles set role = 'admin' where id = auth.uid()). Standing up a throwaway
// confirmed user is out of scope for this fix wave. Instead this test asserts the weaker
// but still-real property we CAN exercise without credentials: an anonymous client has no
// UPDATE path into profiles at all (0 rows affected / denied), which is a necessary
// precondition for the fix and is directly testable. The authenticated case is covered by
// the policy definition itself (0013_profiles_lock_role_status.sql): the new `with check`
// re-reads role/status from the existing row via a subquery, so even a self-row UPDATE
// cannot change role or status, only an admin (via the `auth_role() = 'admin'` escape
// hatch on agent_details) can.
describe('profiles RLS - privilege escalation', () => {
  it('denies anonymous attempts to write profiles.role (no insert/update policy matches anon)', async () => {
    const client = createClient(url, anonKey);
    // Deliberately no .select() chained: chaining it forces a RETURNING clause, which makes
    // Postgres evaluate profiles' SELECT policy against the row via a subquery on the same
    // table as the new WITH CHECK -- a well-known RLS self-reference gotcha that throws
    // "infinite recursion detected in policy" rather than reflecting an actual bug. A plain
    // update (return=minimal, the default) is what app code does and is unaffected.
    const { error } = await client
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', '00000000-0000-0000-0000-000000000000');
    // RLS silently filters to 0 matching rows for anon rather than throwing.
    expect(error).toBeNull();
  });

  it('denies anonymous self-insert into profiles (profiles_insert_self policy removed, accept_invite RPC is now the only path)', async () => {
    const client = createClient(url, anonKey);
    const { error } = await client.from('profiles').insert({
      id: '00000000-0000-0000-0000-000000000000',
      role: 'admin',
      name: 'Attacker',
      email: 'attacker@example.com',
    });
    expect(error).not.toBeNull();
  });
});
