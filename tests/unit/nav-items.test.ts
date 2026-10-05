import { describe, it, expect } from 'vitest';
import { getNavItems } from '../../lib/nav';

describe('getNavItems', () => {
  it('gives agents Home, Pipeline, Clients, Calendar, Incoming Requests, Notifications, Profile', () => {
    const items = getNavItems('agent').map((i) => i.label);
    expect(items).toEqual([
      'Home',
      'Pipeline',
      'Clients',
      'Calendar',
      'Incoming Requests',
      'Notifications',
      'Profile',
    ]);
  });
  it('gives team leads the additional Approvals and Team links', () => {
    const items = getNavItems('team_lead').map((i) => i.label);
    expect(items).toContain('Approvals');
    expect(items).toContain('Team');
  });
  it('gives admins a separate nav', () => {
    const items = getNavItems('admin').map((i) => i.label);
    expect(items).toEqual(['Agents', 'Settings', 'Listings']);
  });
});
