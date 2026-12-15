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
  it('gives team leads the same nav as agents, with no links to unbuilt pages', () => {
    expect(getNavItems('team_lead')).toEqual(getNavItems('agent'));
  });
  it('gives admins a separate nav', () => {
    const items = getNavItems('admin').map((i) => i.label);
    expect(items).toEqual(['Overview', 'Agents', 'Leads & Careers', 'Listings', 'Settings']);
  });
});
