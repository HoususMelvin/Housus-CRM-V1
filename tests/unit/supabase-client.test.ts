import { describe, it, expect, beforeAll } from 'vitest';
import { createClient } from '../../lib/supabase/client';

describe('supabase browser client', () => {
  beforeAll(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL ||= 'https://placeholder.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||= 'placeholder-anon-key';
  });

  it('constructs without throwing given env vars', () => {
    expect(() => createClient()).not.toThrow();
  });
});
