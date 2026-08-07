import type { Role } from './types';

export function getNavItems(role: Role): { label: string; href: string }[] {
  if (role === 'admin') {
    return [
      { label: 'Agents', href: '/admin/agents' },
      { label: 'Settings', href: '/admin/settings' },
      { label: 'Listings', href: '/admin/listings' },
    ];
  }
  const base = [
    { label: 'Pipeline', href: '/dashboard/pipeline' },
    { label: 'Incoming Requests', href: '/dashboard/requests' },
    { label: 'Profile', href: '/dashboard/profile' },
  ];
  if (role === 'team_lead') {
    base.splice(2, 0, { label: 'Approvals', href: '/dashboard/approvals' }, { label: 'Team', href: '/dashboard/team' });
  }
  return base;
}
