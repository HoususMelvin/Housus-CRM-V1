import { getCurrentProfile } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase/server';
import { ChipEditor } from '@/components/dashboard/ChipEditor';
import { AccountSettings } from '@/components/dashboard/AccountSettings';

const LABELS: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent' };

export default async function ProfilePage() {
  const profile = await getCurrentProfile();
  const supabase = await createServerClient();

  const [{ data: agentDetails }, { data: closedDeals }, { data: reviews }] = await Promise.all([
    supabase.from('agent_details').select('rating, coverage_areas, specialties, ren_number').eq('profile_id', profile!.id).single(),
    supabase.from('transactions').select('type, deal_value').eq('agent_id', profile!.id).eq('current_stage', 'Closed').order('created_at', { ascending: false }),
    supabase.from('reviews').select('id, stars, comment, created_at, transactions(client_name, requests(client_name))').eq('agent_id', profile!.id).order('created_at', { ascending: false }),
  ]);

  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className="font-serif text-[28px] text-navy">Agent Profile</h1>
      <div className="mt-3 h-px w-full bg-sand" />

      <div className="mt-6">
        <h2 className="text-lg font-medium text-navy">Account</h2>
        <div className="mt-3">
          <AccountSettings name={profile!.name} phone={profile!.phone} email={profile!.email} renNumber={agentDetails?.ren_number ?? null} />
        </div>
      </div>

      <p className="mt-8 font-serif text-2xl text-navy">
        Rating: {(agentDetails?.rating ?? 5).toFixed(1)} <span className="text-sand">★</span>
      </p>

      <div className="mt-6">
        <h2 className="text-lg font-medium text-navy">Coverage areas</h2>
        <ChipEditor field="coverage_areas" values={agentDetails?.coverage_areas ?? []} />
      </div>

      <div className="mt-6">
        <h2 className="text-lg font-medium text-navy">Specialties</h2>
        <ChipEditor field="specialties" values={agentDetails?.specialties ?? []} />
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-medium text-navy">Closed deals ({closedDeals?.length ?? 0})</h2>
        {!closedDeals || closedDeals.length === 0 ? (
          <p className="mt-3 text-sm text-stone">No closed deals yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {closedDeals.map((deal, i) => (
              <li key={i} className="flex items-center justify-between text-sm text-navy">
                <span>{LABELS[deal.type] ?? deal.type}</span>
                <span>{deal.deal_value ? `RM ${Number(deal.deal_value).toLocaleString('en-US')}` : '—'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-medium text-navy">Client feedback ({reviews?.length ?? 0})</h2>
        {!reviews || reviews.length === 0 ? (
          <p className="mt-3 text-sm text-stone">No feedback yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {reviews.map((review) => {
              const txn = review.transactions as unknown as { client_name: string | null; requests: { client_name: string | null } | null } | null;
              const clientName = txn?.requests?.client_name ?? txn?.client_name ?? 'Client';
              return (
                <li key={review.id} className="rounded-md border border-stone p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-navy">{clientName}</span>
                    <span className="text-sand">{'★'.repeat(review.stars)}{'☆'.repeat(5 - review.stars)}</span>
                  </div>
                  {review.comment && <p className="mt-1.5 text-sm text-navy/70">{review.comment}</p>}
                  <p className="mt-1.5 text-xs text-stone">{new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
