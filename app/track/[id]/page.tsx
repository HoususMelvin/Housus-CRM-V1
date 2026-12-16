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
    <div className="paper-texture flex min-h-screen flex-col items-center bg-bone px-5 py-16 text-onyx">
      <div className="w-full max-w-[560px] rounded-2xl bg-alabaster/95 p-8 shadow-editorial hairline-border sm:p-10">
        <div className="text-center font-serif text-lg tracking-[0.22em] text-mahogany">HOUSUS</div>
        <p className="mt-6 micro-label text-center text-oxblood">Client Journey Tracker</p>
        <h1 className="mt-2 text-center font-serif text-3xl text-onyx">
          Your {TYPE_LABEL[transaction.type] ?? transaction.type} journey
        </h1>
        <p className="mt-2 text-center text-sm text-onyx/65">
          {isClosed
            ? 'This journey has been closed. If you would like to restart or explore other options, please reach out to your advisor.'
            : 'Here\u2019s where things stand — updated as your advisor moves things forward.'}
        </p>
        <div className="mt-6 h-px w-full bg-line" />

        {isClosed ? (
          <div className="mt-8 rounded-xl bg-bone px-5 py-6 text-center hairline-border">
            <p className="text-sm font-medium text-onyx">Journey closed</p>
            <p className="mt-1 text-xs text-onyx/60">Last recorded stage: {transaction.current_stage}</p>
          </div>
        ) : (
          <div className="mt-10 flex flex-col gap-0">
            {PIPELINE_STAGES.map((stage, i) => {
              const isDone = i < currentStageIndex;
              const isCurrent = i === currentStageIndex;
              return (
                <div key={stage} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={`h-3.5 w-3.5 flex-shrink-0 rounded-full border-[1.5px] ${
                        isDone || isCurrent ? 'border-oxblood bg-oxblood' : 'border-taupe bg-bone'
                      }`}
                    />
                    {i < PIPELINE_STAGES.length - 1 && (
                      <span className={`w-px flex-1 ${isDone ? 'bg-oxblood' : 'bg-line'}`} style={{ minHeight: '32px' }} />
                    )}
                  </div>
                  <div className="pb-8">
                    <p className={`text-sm ${isCurrent ? 'font-semibold text-oxblood' : isDone ? 'text-onyx' : 'text-onyx/45'}`}>
                      {stage}
                    </p>
                    {isCurrent && <p className="mt-0.5 micro-label text-[9px] text-oxblood">In progress</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-4 text-center text-xs text-onyx/55">Questions? Reach out to your Housus advisor directly.</p>
      </div>
    </div>
  );
}
