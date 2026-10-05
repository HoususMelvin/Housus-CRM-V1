import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/public/SiteHeader';
import { createPublicClient } from '@/lib/supabase/public';

export const revalidate = 60;

export default async function AgentDetailPage({ params }: { params: { id: string } }) {
  const supabase = createPublicClient();
  const { data: agent, error: agentError } = await supabase
    .from('profiles')
    .select('id, name, bio, years_active, agent_details!agent_details_profile_id_fkey(rating, coverage_areas, specialties, photo_url)')
    .eq('id', params.id)
    .eq('role', 'agent')
    .maybeSingle();
  if (agentError) console.error('Failed to load agent:', agentError);
  if (!agent) notFound();

  const { data: reviews, error: reviewsError } = await supabase
    .from('agent_reviews')
    .select('*')
    .eq('agent_id', params.id)
    .eq('is_published', true)
    .order('created_at', { ascending: false });
  if (reviewsError) console.error('Failed to load agent reviews:', reviewsError);

  const details = (
    agent as unknown as { agent_details: { rating: number | null; coverage_areas: string[] | null; specialties: string[] | null; photo_url: string | null } | null }
  ).agent_details;
  const initials = agent.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2);

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-12 text-center">
        {details?.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={details.photo_url} alt={agent.name} className="mx-auto h-24 w-24 rounded-full object-cover object-top" />
        ) : (
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-navy font-serif text-3xl text-ivory">{initials}</div>
        )}
        <h1 className="mt-4 font-serif text-3xl text-navy">{agent.name}</h1>
        <p className="mt-1 text-sm text-navy/60">
          {details?.rating ? `★ ${details.rating.toFixed(1)}` : ''}
          {agent.years_active ? ` · Housus agent since ${new Date().getFullYear() - agent.years_active}` : ''}
        </p>
        <div className="mx-auto mt-4 flex max-w-md flex-wrap justify-center gap-2">
          {(details?.coverage_areas ?? []).map((area: string) => (
            <span key={area} className="rounded-full border border-stone px-3 py-1 text-xs text-navy">{area}</span>
          ))}
        </div>
        {agent.bio && <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-navy/80">{agent.bio}</p>}

        {(reviews ?? []).length > 0 && (
          <div className="mx-auto mt-12 max-w-2xl text-left">
            <h2 className="mb-4 text-center font-serif text-xl text-navy">Client Feedback</h2>
            {(reviews ?? []).map((r) => (
              <div key={r.id} className="mb-3 rounded-md border border-stone p-4">
                <div className="text-sand">{'★'.repeat(Math.round(r.stars))}</div>
                <p className="mt-1 font-serif text-sm text-navy">&quot;{r.comment}&quot;</p>
                <div className="mt-1 text-xs text-navy/55">— {r.client_name}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
