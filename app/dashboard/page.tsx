import { redirect } from 'next/navigation';
import { DashboardWorkspace } from '@/components/dashboard/DashboardWorkspace';
import { loadDashboardData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function AgentDashboardHomePage() {
  const data = await loadDashboardData();
  if (data.profile.needsOnboarding) {
    redirect('/dashboard/onboarding');
  }
  return <DashboardWorkspace initialTab="overview" initialData={data} />;
}
