import { redirect } from 'next/navigation';
import { AdvisorOnboardingForm } from '@/components/dashboard/AdvisorOnboardingForm';
import { loadDashboardData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function AdvisorOnboardingPage() {
  const data = await loadDashboardData();
  if (data.profile.role === 'Admin') {
    redirect('/admin');
  }

  return (
    <div className="paper-texture min-h-screen bg-bone px-4 py-12 sm:px-6 lg:py-16">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="text-center">
          <span className="font-serif text-xl tracking-[0.22em] text-mahogany">HOUSUS</span>
          <p className="mt-1 micro-label text-[10px] text-onyx/60">Advisor Onboarding</p>
        </div>

        <AdvisorOnboardingForm profile={data.profile} mode="onboarding" />
      </div>
    </div>
  );
}
