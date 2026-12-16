import { DashboardWorkspace } from '@/components/dashboard/DashboardWorkspace';
import { loadDashboardData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function AgentNotificationsPage() {
  const data = await loadDashboardData();
  return <DashboardWorkspace initialTab="notifications" initialData={data} />;
}
