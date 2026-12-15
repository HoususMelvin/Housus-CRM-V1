import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PIPELINE_STAGES } from '@/lib/pipeline';

export const metadata: Metadata = {
  title: 'Journey Tracker | Housus',
  robots: { index: false, follow: false },
};

const TYPE_LABEL: Record<string, string> = {
  buy: 'Buy',
  sell: 'Sell',
  rental: 'Rent',
  property_management: 'Property Management',
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ClientJourneyTrackerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const supabase = createPublicClient();

  // Prefer the single-UUID RPC (migration 0046); fall back to narrow select if 0046 isn't applied yet.
  let transaction: { id: string; type: string; current_stage: string; is_dead?: boolean | null } | null = null;
  const rpcRes = await supabase.rpc('get_public_transaction_status', { p_id: id });
  if (!rpcRes.error && Array.isArray(rpcRes.data)) {
    transaction = rpcRes.data[0] ?? null;
  } else if (rpcRes.error?.code === 'PGRST202') {
    const { data } = await supabase.from('transactions').select('id, type, current_stage, is_dead').eq('id', id).single();
    transaction = data;
  }

  if (!transaction) notFound();

  const isClosed = Boolean(transaction.is_dead);
  const currentStageIndex = PIPELINE_STAGES.indexOf(transaction.current_stage as (typeof PIPELINE_STAGES)[number]);

  return (
    <div className="flex min-h-screen flex-col items-center bg-ivory px-6 py-16">
      <div className="w-full max-w-[560px]">
        <div className="text-center font-serif text-lg tracking-widest text-navy">HOUSUS</div>
        <h1 className="mt-8 font-serif text-[26px] text-navy">Your {TYPE_LABEL[transaction.type] ?? transaction.type} journey</h1>
        <p className="mt-1 text-sm text-navy/60">
          {isClosed
            ? 'This journey has been closed. If you would like to restart or explore other options, please reach out to your advisor.'
            : 'Here\u2019s where things stand — updated as your agent moves things forward.'}
        </p>
        <div className="mt-6 h-px w-full bg-sand" />

        {isClosed ? (
          <div className="mt-10 rounded-md border border-stone bg-ivory px-5 py-6 text-center">
            <p className="text-sm font-medium text-navy">Journey closed</p>
            <p className="mt-1 text-xs text-navy/60">Last recorded stage: {transaction.current_stage}</p>
          </div>
        ) : (
          <div className="mt-12 flex flex-col gap-0">
            {PIPELINE_STAGES.map((stage, i) => {
              const isDone = i < currentStageIndex;
              const isCurrent = i === currentStageIndex;
              return (
                <div key={stage} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className={`h-3 w-3 flex-shrink-0 rounded-full border-[1.5px] ${isDone || isCurrent ? 'border-navy bg-navy' : 'border-stone bg-ivory'}`} />
                    {i < PIPELINE_STAGES.length - 1 && <span className={`w-px flex-1 ${isDone ? 'bg-navy' : 'bg-stone'}`} style={{ minHeight: '32px' }} />}
                  </div>
                  <div className="pb-8">
                    <p className={`text-sm ${isCurrent ? 'font-medium text-navy' : isDone ? 'text-navy' : 'text-navy/40'}`}>{stage}</p>
                    {isCurrent && <p className="mt-0.5 text-xs text-sand">In progress</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-4 text-center text-xs text-navy/50">Questions? Reach out to your agent directly.</p>
      </div>
    </div>
  );
}
