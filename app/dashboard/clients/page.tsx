import { DashboardWorkspace } from '@/components/dashboard/DashboardWorkspace';
import { loadDashboardData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function AgentClientsPage() {
  const data = await loadDashboardData();
  return <DashboardWorkspace initialTab="clients" initialData={data} />;
}
