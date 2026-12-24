import { notFound } from 'next/navigation';
import { getCurrentProfile } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase/server';
import { PIPELINE_STAGES } from '@/lib/pipeline';
import { getLeadTemperature } from '@/lib/lead-temperature';
import { AgentDetailShell } from '@/components/dashboard/AgentDetailShell';
import { FinancialsPanel } from '@/components/dashboard/FinancialsPanel';
import { ChecklistPanel } from '@/components/dashboard/ChecklistPanel';
import { StageAdvancer } from '@/components/dashboard/StageAdvancer';

const TYPE_LABEL: Record<string, string> = {
  buy: 'Buy',
  sell: 'Sell',
  rental: 'Rent',
  property_management: 'Property Mgmt',
};

function toInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function TransactionWorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [profile, supabase] = await Promise.all([getCurrentProfile(), createServerClient()]);
  if (!profile) notFound();

  const [{ data: agentDetails }, { data: transaction }, { data: settingsRow }] = await Promise.all([
    supabase.from('agent_details').select('ren_number, photo_url, coverage_areas').eq('profile_id', profile.id).maybeSingle(),
    supabase
      .from('transactions')
      .select(
        'id, type, current_stage, deal_value, commission_rate, last_contacted_at, is_dead, client_name, client_phone, client_email, client_interest, requests(client_name, client_phone, client_email, preferred_location, properties(title, area))',
      )
      .eq('id', id)
      .single(),
    supabase.from('settings').select('value').eq('key', 'agent_commission_split_pct').maybeSingle(),
  ]);
  if (!transaction) notFound();

  const [{ data: documents }, { data: activity }] = await Promise.all([
    supabase.from('documents').select('id, name, status').eq('transaction_id', id).order('created_at', { ascending: false }),
    supabase.from('activity_log').select('id, event, created_at').eq('entity_type', 'transaction').eq('entity_id', id).order('created_at', { ascending: false }),
  ]);

  const request = transaction.requests as unknown as {
    client_name: string | null;
    client_phone: string | null;
    client_email: string | null;
    preferred_location: string | null;
    properties: { title?: string | null; area: string } | null;
  } | null;
  const clientName = transaction.client_name ?? request?.client_name ?? 'Client';
  const clientPhone = transaction.client_phone ?? request?.client_phone ?? null;
  const clientEmail = transaction.client_email ?? request?.client_email ?? null;
  const area =
    request?.properties?.title ??
    transaction.client_interest ??
    request?.properties?.area ??
    request?.preferred_location ??
    'Unspecified property';
  const agentSplitPct = Number(settingsRow?.value ?? 0.7);
  const currentStageIndex = PIPELINE_STAGES.indexOf(transaction.current_stage as (typeof PIPELINE_STAGES)[number]);
  const nextStage = PIPELINE_STAGES[currentStageIndex + 1] ?? null;
  const temperature = getLeadTemperature(transaction.last_contacted_at, transaction.is_dead);

  const areas = (agentDetails?.coverage_areas as string[] | null) ?? [];
  const shellProfile = {
    name: profile.name,
    initials: toInitials(profile.name),
    roleLabel: profile.role === 'admin' ? 'Admin' : profile.role === 'team_lead' ? 'Team Lead' : 'Agent',
    rawRole: profile.role,
    license: [agentDetails?.ren_number || 'Pending REN', areas[0] || 'Kuala Lumpur'].join(' • '),
    photoUrl: (agentDetails?.photo_url as string | null) ?? null,
  };

  return (
    <AgentDetailShell
      profile={shellProfile}
      transactionId={id}
      activeView="transaction"
      clientName={clientName}
      clientPhone={clientPhone}
      clientEmail={clientEmail}
      subtitle={`${TYPE_LABEL[transaction.type as string] ?? transaction.type} · ${area}`}
      stage={transaction.current_stage as string}
      temperature={temperature}
      isArchived={Boolean(transaction.is_dead)}
    >
      {/* PURCHASE JOURNEY STEPPER (Vertical on mobile, horizontal on sm+) */}
      <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <span className="micro-label text-[9px] text-oxblood">Pipeline Progression</span>
        <h2 className="mt-0.5 font-serif text-xl text-onyx">Purchase Journey</h2>

        {/* Mobile vertical stepper */}
        <div className="mt-5 flex flex-col gap-0 sm:hidden">
          {PIPELINE_STAGES.map((stage, i) => {
            const isDone = i < currentStageIndex;
            const isCurrent = i === currentStageIndex;
            return (
              <div key={stage} className="flex gap-3.5">
                <div className="flex flex-col items-center">
                  <span
                    className={`h-3 w-3 shrink-0 rounded-full border-[1.5px] ${
                      isDone || isCurrent ? 'border-oxblood bg-oxblood' : 'border-taupe bg-bone'
                    }`}
                  />
                  {i < PIPELINE_STAGES.length - 1 && (
                    <span className={`w-px flex-1 ${isDone ? 'bg-oxblood' : 'bg-line'}`} style={{ minHeight: '22px' }} />
                  )}
                </div>
                <div className="pb-4">
                  <p className={`text-xs ${isCurrent ? 'font-semibold text-oxblood' : isDone ? 'text-onyx' : 'text-onyx/45'}`}>
                    {stage}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop horizontal stepper */}
        <div className="mt-6 mb-6 hidden items-start sm:flex">
          {PIPELINE_STAGES.map((stage, i) => {
            const isDone = i < currentStageIndex;
            const isCurrent = i === currentStageIndex;
            return (
              <div key={stage} className="relative flex flex-1 flex-col items-center gap-2 text-center">
                {i > 0 && (
                  <span
                    className={`absolute right-1/2 left-[-50%] top-1.5 h-px ${
                      i <= currentStageIndex ? 'bg-oxblood' : 'bg-line'
                    }`}
                  />
                )}
                <span
                  className={`relative z-10 h-3.5 w-3.5 rounded-full border-[1.5px] ${
                    isDone || isCurrent ? 'border-oxblood bg-oxblood' : 'border-taupe bg-bone'
                  }`}
                />
                <span
                  className={`text-[11px] leading-tight ${
                    isCurrent ? 'font-semibold text-oxblood' : isDone ? 'font-medium text-onyx' : 'text-onyx/45'
                  }`}
                >
                  {stage}
                </span>
              </div>
            );
          })}
        </div>

        {!transaction.is_dead && <StageAdvancer transactionId={id} nextStage={nextStage} />}
      </div>

      {/* COMMISSION SPLIT */}
      <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <span className="micro-label text-[9px] text-oxblood">Deal Economics</span>
        <h2 className="mt-0.5 mb-4 font-serif text-xl text-onyx">Value &amp; Commission Split</h2>
        <FinancialsPanel
          transactionId={id}
          dealValue={transaction.deal_value}
          commissionRate={transaction.commission_rate}
          agentSplitPct={agentSplitPct}
        />
      </div>

      {/* DOCUMENT CHECKLIST */}
      <div id="checklist" className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <span className="micro-label text-[9px] text-oxblood">Compliance &amp; Closing</span>
        <h2 className="mt-0.5 mb-4 font-serif text-xl text-onyx">Document Checklist</h2>
        <ChecklistPanel transactionId={id} documents={documents ?? []} />
      </div>

      {/* ACTIVITY LOG */}
      <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <span className="micro-label text-[9px] text-oxblood">Audit Trail</span>
        <h2 className="mt-0.5 mb-4 font-serif text-xl text-onyx">Activity Log</h2>
        {!activity || activity.length === 0 ? (
          <p className="text-xs text-onyx/60">No stage transitions recorded yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {activity.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <span className="font-medium text-onyx">{entry.event}</span>
                <span className="text-[11px] text-onyx/55">
                  {new Date(entry.created_at).toLocaleString('en-MY', {
                    day: '2-digit',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AgentDetailShell>
  );
}
