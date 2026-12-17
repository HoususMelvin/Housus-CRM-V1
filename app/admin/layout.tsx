import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth';
import { AdminShell } from '@/components/admin/AdminShell';
import { ViewerWatermark } from '@/components/layout/ViewerWatermark';

export const metadata: Metadata = {
  title: 'Admin Console | Housus',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(['admin']);
  return (
    <AdminShell profile={profile}>
      <ViewerWatermark email={profile.email} userId={profile.id} />
      {children}
    </AdminShell>
  );
}
