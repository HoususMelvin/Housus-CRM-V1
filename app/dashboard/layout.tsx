import { requireRole } from '@/lib/auth';
import { getNavItems } from '@/lib/nav';
import { Sidebar } from '@/components/Sidebar';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(['agent', 'team_lead']);
  const navItems = getNavItems(profile.role);
  return (
    <div className="min-h-screen md:flex">
      <Sidebar navItems={navItems} profile={profile} />
      <main className="flex-1 bg-ivory p-4 md:p-8">{children}</main>
    </div>
  );
}
