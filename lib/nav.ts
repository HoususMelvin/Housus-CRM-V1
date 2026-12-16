import type { Role } from './types';

export function getNavItems(role: Role): { label: string; href: string }[] {
  if (role === 'admin') {
    return [
      { label: 'Overview', href: '/admin' },
      { label: 'Agents', href: '/admin/agents' },
      { label: 'Leads & Careers', href: '/admin/leads' },
      { label: 'Listings', href: '/admin/listings' },
      { label: 'Settings', href: '/admin/settings' },
    ];
  }
  return [
    { label: 'Home', href: '/dashboard' },
    { label: 'Pipeline', href: '/dashboard/pipeline' },
    { label: 'Clients', href: '/dashboard/clients' },
    { label: 'Calendar', href: '/dashboard/calendar' },
    { label: 'Incoming Requests', href: '/dashboard/requests' },
    { label: 'Notifications', href: '/dashboard/notifications' },
    { label: 'Profile', href: '/dashboard/profile' },
  ];
}
