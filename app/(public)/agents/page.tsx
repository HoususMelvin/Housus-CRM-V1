import { SiteHeader } from '@/components/public/SiteHeader';
import { AgentCard } from '@/components/public/AgentCard';
import { LeadForm } from '@/components/public/LeadForm';
import { createPublicClient } from '@/lib/supabase/public';

export const revalidate = 60;

export default async function AgentsPage() {
  const supabase = createPublicClient();
  const { data: agents, error } = await supabase
    .from('profiles')
    .select('id, name, agent_details!agent_details_profile_id_fkey(rating, coverage_areas, specialties, quote, blurb, photo_url)')
    .eq('role', 'agent')
    .eq('status', 'active');
  if (error) console.error('Failed to load agents:', error);

  type AgentRow = {
    id: string;
    name: string;
    agent_details: { rating: number | null; coverage_areas: string[] | null; specialties: string[] | null; quote: string | null; blurb: string | null; photo_url: string | null } | null;
  };

  const list = ((agents ?? []) as unknown as AgentRow[]).map((a) => ({
    id: a.id,
    name: a.name,
    rating: a.agent_details?.rating ?? 0,
    coverage_areas: a.agent_details?.coverage_areas ?? [],
    specialties: a.agent_details?.specialties ?? [],
    quote: a.agent_details?.quote ?? null,
    blurb: a.agent_details?.blurb ?? null,
    photo_url: a.agent_details?.photo_url ?? null,
  }));

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-14 text-center">
        <h1 className="font-serif text-4xl text-navy">Meet the People Behind Housus</h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-navy/75 sm:whitespace-nowrap">
          Local expertise, personal attention. Every Housus agent is vetted for market knowledge and client care.
        </p>
        <div className="mx-auto mt-20 grid max-w-4xl grid-cols-1 gap-x-6 gap-y-24 text-left sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => <AgentCard key={a.id} agent={a} />)}
        </div>
      </div>
      <div className="px-12 py-14">
        <div className="flex flex-col items-start gap-6 rounded-lg bg-cream p-11 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
          <div className="max-w-sm">
            <h2 className="font-serif text-2xl text-navy">Ready to work with one of us?</h2>
            <p className="mt-2.5 text-sm text-navy/70">Tell us what you&apos;re looking for and we&apos;ll match you with the right agent.</p>
          </div>
          <div className="w-full max-w-lg flex-1">
            <LeadForm submitLabel="Get in touch →" showMessage={false} showPreferences />
          </div>
        </div>
      </div>
    </div>
  );
}
