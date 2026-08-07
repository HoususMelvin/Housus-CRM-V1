import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

describe('properties RLS', () => {
  it('rejects anonymous select (no anon policy defined here)', async () => {
    const client = createClient(url, anonKey);
    const { data, error } = await client.from('properties').select('*');
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
