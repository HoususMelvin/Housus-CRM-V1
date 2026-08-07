import type { Role } from '@/lib/types';

const LABELS: Record<Role, string> = { agent: 'AGENT', team_lead: 'TEAM LEAD', admin: 'ADMIN' };

export function RoleBadge({ role }: { role: Role }) {
  return <span className="rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-navy">{LABELS[role]}</span>;
}
