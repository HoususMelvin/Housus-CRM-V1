import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createServerClient } from '@/lib/supabase/server';
import { PIPELINE_STAGES } from '@/lib/pipeline';
import { FinancialsPanel } from '@/components/dashboard/FinancialsPanel';
import { ChecklistPanel } from '@/components/dashboard/ChecklistPanel';
import { StageAdvancer } from '@/components/dashboard/StageAdvancer';

const TYPE_LABEL: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent', property_management: 'Property Mgmt' };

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
    <div className="paper-texture min-h-screen bg-bone text-onyx">
      <header className="sticky top-0 z-20 border-b border-taupe/20 bg-mahogany px-5 py-4 text-[#E8DED2] sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <Link href="/dashboard/pipeline" className="micro-label text-[10px] text-taupe hover:text-[#E8DED2]">
            ← Back to Pipeline
          </Link>
          <div className="flex items-center gap-4">
            <Link href={`/track/${id}`} className="micro-label text-[10px] text-taupe hover:text-[#E8DED2]">
              Client Tracker →
            </Link>
            <Link href={`/dashboard/clients/${id}`} className="micro-label text-[10px] text-[#E8DED2] hover:underline">
              Client Dossier →
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-6 px-5 py-8 sm:px-8">
        <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
          <span className="micro-label text-oxblood">Transaction Workspace</span>
          <h1 className="mt-1 font-serif text-3xl text-onyx">{clientName}</h1>
          <p className="mt-1 text-sm text-onyx/65">{area} · {TYPE_LABEL[transaction.type as string] ?? transaction.type}</p>

          <div className="mt-6 flex items-baseline justify-between pt-5 hairline-t">
            <p className="micro-label text-[9px] text-onyx/60">Purchase Journey</p>
            <Link href={`/track/${id}`} className="micro-label text-[9px] text-oxblood hover:underline">
              View as client sees it →
            </Link>
          </div>
          <div className="relative mt-5 mb-5 flex items-start">
            <div className="absolute left-[8%] right-[8%] top-1.5 h-px bg-line" />
            {PIPELINE_STAGES.map((stage, i) => (
              <div key={stage} className={`relative flex flex-1 flex-col items-center gap-1.5 text-center ${i > currentStageIndex ? 'opacity-40' : ''}`}>
                <span className={`h-3 w-3 rounded-full border-[1.5px] ${i <= currentStageIndex ? 'border-oxblood bg-oxblood' : 'border-taupe bg-bone'}`} />
                <span className="text-[10px] font-medium leading-tight text-onyx">{stage}</span>
              </div>
            ))}
          </div>
          <StageAdvancer transactionId={id} nextStage={nextStage} />
        </div>

        <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
          <p className="mb-3.5 micro-label text-[9px] text-oxblood">Commission Split</p>
          <FinancialsPanel
            transactionId={id}
            dealValue={transaction.deal_value}
            commissionRate={transaction.commission_rate}
            agentSplitPct={agentSplitPct}
          />
        </div>

        <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
          <p className="mb-3.5 micro-label text-[9px] text-oxblood">Document Checklist</p>
          <ChecklistPanel transactionId={id} documents={documents ?? []} />
        </div>

        <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
          <p className="mb-3.5 micro-label text-[9px] text-oxblood">Activity Log</p>
          {!activity || activity.length === 0 ? (
            <p className="text-xs text-onyx/60">No activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {activity.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-onyx">{entry.event}</span>
                  <span className="text-xs text-onyx/55">
                    {new Date(entry.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
