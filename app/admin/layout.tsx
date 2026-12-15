import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth';
import { getNavItems } from '@/lib/nav';
import { Sidebar } from '@/components/Sidebar';

export const metadata: Metadata = {
  title: 'Admin | Housus',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(['admin']);
  const navItems = getNavItems('admin');
  return (
    <div className="flex min-h-screen">
      <Sidebar navItems={navItems} profile={profile} />
      <main className="flex-1 bg-ivory p-8">{children}</main>
    </div>
  );
}
