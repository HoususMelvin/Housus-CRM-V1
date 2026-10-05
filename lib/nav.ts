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
    { label: 'Home', href: '/dashboard' },
    { label: 'Pipeline', href: '/dashboard/pipeline' },
    { label: 'Clients', href: '/dashboard/clients' },
    { label: 'Calendar', href: '/dashboard/calendar' },
    { label: 'Incoming Requests', href: '/dashboard/requests' },
    { label: 'Notifications', href: '/dashboard/notifications' },
    { label: 'Profile', href: '/dashboard/profile' },
  ];
  if (role === 'team_lead') {
    base.splice(6, 0, { label: 'Approvals', href: '/dashboard/approvals' }, { label: 'Team', href: '/dashboard/team' });
  }
  return base;
}
