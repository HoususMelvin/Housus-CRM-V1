import { describe, it, expect } from 'vitest';
import { isRoleAllowed } from '../../lib/auth';

describe('isRoleAllowed', () => {
  it('allows a role in the list', () => {
    expect(isRoleAllowed('agent', ['agent', 'team_lead'])).toBe(true);
  });
  it('rejects a role not in the list', () => {
    expect(isRoleAllowed('admin', ['agent', 'team_lead'])).toBe(false);
  });
});
