import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { getNavItems } from '@/lib/nav';
import { RoleBadge } from '@/components/ui/RoleBadge';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(['agent', 'team_lead']);
  const navItems = getNavItems(profile.role);
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 flex-col justify-between bg-navy p-6 text-ivory">
        <div>
          <div className="mb-10 font-serif text-lg tracking-widest">HOUSUS</div>
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className="rounded px-3 py-2 text-sm hover:bg-white/10">{item.label}</Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-2">
          <div className="text-sm">{profile.name}</div>
          <RoleBadge role={profile.role} />
          <Link href="/auth/login" className="text-xs opacity-60">Sign out</Link>
        </div>
      </aside>
      <main className="flex-1 bg-ivory p-8">{children}</main>
    </div>
  );
}
