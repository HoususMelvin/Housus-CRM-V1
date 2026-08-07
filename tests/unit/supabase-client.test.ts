import { describe, it, expect } from 'vitest';
import { createClient } from '../../lib/supabase/client';

describe('supabase browser client', () => {
  it('constructs without throwing given env vars', () => {
    expect(() => createClient()).not.toThrow();
  });
});
