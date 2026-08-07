import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

describe('profiles RLS', () => {
  it('rejects anonymous select', async () => {
    const client = createClient(url, anonKey);
    const { data, error } = await client.from('profiles').select('*');
    // anon (unauthenticated) has no matching policy -> empty result, not an error
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
