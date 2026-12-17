import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth';
import { ViewerWatermark } from '@/components/layout/ViewerWatermark';

export const metadata: Metadata = {
  title: 'Agent Dashboard | Housus',
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(['agent', 'team_lead']);
  return (
    <>
      <ViewerWatermark email={profile.email} userId={profile.id} />
      {children}
    </>
  );
}
