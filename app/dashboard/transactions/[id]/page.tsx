import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createServerClient } from '@/lib/supabase/server';
import { PIPELINE_STAGES } from '@/lib/pipeline';
import { FinancialsPanel } from '@/components/dashboard/FinancialsPanel';
import { ChecklistPanel } from '@/components/dashboard/ChecklistPanel';
import { StageAdvancer } from '@/components/dashboard/StageAdvancer';

const TYPE_LABEL: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent' };

export default async function TransactionWorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerClient();

  const [{ data: transaction }, { data: settingsRow }] = await Promise.all([
    supabase.from('transactions').select('id, type, current_stage, deal_value, commission_rate, client_name, client_interest, requests(client_name, preferred_location, properties(area))').eq('id', id).single(),
    supabase.from('settings').select('value').eq('key', 'agent_commission_split_pct').single(),
  ]);
  if (!transaction) notFound();

  const [{ data: documents }, { data: activity }] = await Promise.all([
    supabase.from('documents').select('id, name, status').eq('transaction_id', id).order('created_at', { ascending: false }),
    supabase.from('activity_log').select('id, event, created_at').eq('entity_type', 'transaction').eq('entity_id', id).order('created_at', { ascending: false }),
  ]);

  const request = transaction.requests as unknown as { client_name: string | null; preferred_location: string | null; properties: { area: string } | null } | null;
  const clientName = request?.client_name ?? transaction.client_name ?? 'Client';
  const area = request?.properties?.area ?? request?.preferred_location ?? transaction.client_interest ?? 'Unspecified area';
  const agentSplitPct = Number(settingsRow?.value ?? 0.7);
  const currentStageIndex = PIPELINE_STAGES.indexOf(transaction.current_stage as (typeof PIPELINE_STAGES)[number]);
  const nextStage = PIPELINE_STAGES[currentStageIndex + 1] ?? null;

  return (
    <div className="mx-auto max-w-[700px]">
      <Link href={`/dashboard/clients/${id}`} className="text-sm text-navy/60 underline hover:no-underline">← Back to client</Link>
      <div className="mt-3 flex items-baseline gap-2.5">
        <h1 className="font-serif text-[28px] text-navy">Transaction — {clientName}</h1>
      </div>
      <p className="mt-0.5 text-sm text-navy/60">{area} · {TYPE_LABEL[transaction.type as string] ?? transaction.type}</p>
      <div className="mt-4 h-px w-full bg-sand" />

      <div className="mt-7 flex items-baseline justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-navy/50">Purchase Journey</p>
        <Link href={`/track/${id}`} className="text-xs text-navy/60 underline hover:no-underline">View as client sees it →</Link>
      </div>
      <div className="relative mt-4 mb-4 flex items-start">
        <div className="absolute left-[11%] right-[11%] top-1.5 h-px bg-stone" />
        {PIPELINE_STAGES.map((stage, i) => (
          <div key={stage} className={`relative flex flex-1 flex-col items-center gap-1.5 text-center ${i > currentStageIndex ? 'opacity-40' : ''}`}>
            <span className={`h-3 w-3 rounded-full border-[1.5px] ${i <= currentStageIndex ? 'border-navy bg-navy' : 'border-stone bg-ivory'}`} />
            <span className="text-[10px] font-medium leading-tight text-navy">{stage}</span>
          </div>
        ))}
      </div>
      <div className="mb-8">
        <StageAdvancer transactionId={id} nextStage={nextStage} />
      </div>

      <p className="mb-3.5 text-xs font-medium uppercase tracking-wide text-navy/50">Commission Split</p>
      <FinancialsPanel
        transactionId={id}
        dealValue={transaction.deal_value}
        commissionRate={transaction.commission_rate}
        agentSplitPct={agentSplitPct}
      />

      <p className="mb-3.5 mt-8 text-xs font-medium uppercase tracking-wide text-navy/50">Checklist</p>
      <ChecklistPanel transactionId={id} documents={documents ?? []} />

      <p className="mb-3.5 mt-8 text-xs font-medium uppercase tracking-wide text-navy/50">Activity</p>
      {!activity || activity.length === 0 ? (
        <p className="text-sm text-stone">No activity recorded yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {activity.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between border-b border-stone pb-2 text-sm">
              <span className="text-navy">{entry.event}</span>
              <span className="text-navy/50">{new Date(entry.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex justify-end">
        <Link href={`/dashboard/clients/${id}`} className="text-sm text-navy underline hover:no-underline">View client record →</Link>
      </div>
    </div>
  );
}
