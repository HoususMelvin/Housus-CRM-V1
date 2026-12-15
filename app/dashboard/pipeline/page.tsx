import { DashboardWorkspace } from '@/components/dashboard/DashboardWorkspace';
import { loadDashboardData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function AgentPipelinePage() {
  const data = await loadDashboardData();
  return <DashboardWorkspace initialTab="pipeline" initialData={data} />;
}
