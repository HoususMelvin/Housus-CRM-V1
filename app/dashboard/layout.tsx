import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Agent Dashboard | Housus',
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireRole(['agent', 'team_lead', 'admin']);
  return <>{children}</>;
}
