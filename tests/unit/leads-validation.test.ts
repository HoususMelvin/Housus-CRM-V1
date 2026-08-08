import { describe, it, expect } from 'vitest';
import { validateLead } from '../../lib/leads-validation';

describe('validateLead', () => {
  it('requires a name', () => {
    expect(validateLead({ name: '', email: '', phone: '' }).ok).toBe(false);
  });
  it('rejects a malformed email even when non-empty', () => {
    expect(validateLead({ name: 'Jane', email: 'not-an-email', phone: '' }).ok).toBe(false);
  });
  it('accepts a valid email with no phone', () => {
    expect(validateLead({ name: 'Jane', email: 'jane@example.com', phone: '' }).ok).toBe(true);
  });
  it('accepts a phone with no email', () => {
    expect(validateLead({ name: 'Jane', email: '', phone: '017-6269399' }).ok).toBe(true);
  });
  it('rejects when both email and phone are empty', () => {
    expect(validateLead({ name: 'Jane', email: '', phone: '' }).ok).toBe(false);
  });
});
