import { DashboardWorkspace } from '@/components/dashboard/DashboardWorkspace';
import { loadDashboardData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function AgentRequestsPage() {
  const data = await loadDashboardData();
  return <DashboardWorkspace initialTab="requests" initialData={data} />;
}
