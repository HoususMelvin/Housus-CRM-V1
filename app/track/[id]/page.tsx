import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PIPELINE_STAGES } from '@/lib/pipeline';

const TYPE_LABEL: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent' };

export default async function ClientJourneyTrackerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createPublicClient();

  const { data: transaction } = await supabase.from('transactions').select('id, type, current_stage').eq('id', id).single();
  if (!transaction) notFound();

  const currentStageIndex = PIPELINE_STAGES.indexOf(transaction.current_stage as (typeof PIPELINE_STAGES)[number]);

  return (
    <div className="flex min-h-screen flex-col items-center bg-ivory px-6 py-16">
      <div className="w-full max-w-[560px]">
        <div className="text-center font-serif text-lg tracking-widest text-navy">HOUSUS</div>
        <h1 className="mt-8 font-serif text-[26px] text-navy">Your {TYPE_LABEL[transaction.type] ?? transaction.type} journey</h1>
        <p className="mt-1 text-sm text-navy/60">Here&apos;s where things stand — updated as your agent moves things forward.</p>
        <div className="mt-6 h-px w-full bg-sand" />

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

        <p className="mt-4 text-center text-xs text-navy/50">Questions? Reach out to your agent directly.</p>
      </div>
    </div>
  );
}
