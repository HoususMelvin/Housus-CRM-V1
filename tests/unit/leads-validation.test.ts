import { describe, it, expect } from 'vitest';
import { validateLead } from '../../lib/leads-validation';

describe('validateLead', () => {
  it('requires name and email', () => {
    const result = validateLead({ name: '', email: '', phone: '' });
    expect(result.ok).toBe(false);
  });
  it('rejects an invalid email', () => {
    const result = validateLead({ name: 'Jane', email: 'not-an-email', phone: '' });
    expect(result.ok).toBe(false);
  });
  it('accepts a valid minimal lead', () => {
    const result = validateLead({ name: 'Jane', email: 'jane@example.com', phone: '' });
    expect(result.ok).toBe(true);
  });
});
