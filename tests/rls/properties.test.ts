import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// properties_select_public_verified (0017) lets an anon client read verified properties;
// it must never see pending/rejected ones. This asserts the real invariant -- every row
// an anon client can see must be verified -- rather than assuming the table is empty,
// which only held by coincidence before any verified listings existed.
describe('properties RLS', () => {
  it('only ever returns verified rows to an anonymous client', async () => {
    const client = createClient(url, anonKey);
    // 0021 grants anon column-level select only on this explicit list (not '*') --
    // select the granted columns rather than everything.
    const { data, error } = await client
      .from('properties')
      .select(
        'id, title, description, area, price, price_max, size, bedrooms, bathrooms, photos, listing_category, is_featured, listed_by_agent_id, created_at, verification_status'
      );
    expect(error).toBeNull();
    for (const row of data ?? []) {
      expect(row.verification_status).toBe('verified');
    }
  });
});
