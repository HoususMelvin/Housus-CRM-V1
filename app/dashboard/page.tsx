import { getCurrentProfile } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase/server';
import { PIPELINE_STAGES } from '@/lib/pipeline';
import { getLeadTemperature } from '@/lib/lead-temperature';

const TYPE_BADGE: Record<string, string> = {
  viewing: 'bg-brick/15 text-brick',
  call: 'bg-slate/15 text-[#5A6B84]',
  meeting: 'bg-sand/25 text-navy',
};

export default async function AgentHomePage() {
  const profile = await getCurrentProfile();
  const supabase = await createServerClient();

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const [{ count: newLeadsCount }, { data: transactions }, { count: pendingDocsCount }, { data: agenda }] = await Promise.all([
    supabase.from('requests').select('id', { count: 'exact', head: true }).eq('assigned_agent_id', profile!.id).eq('status', 'assigned'),
    supabase.from('transactions').select('current_stage, last_contacted_at, is_dead').eq('agent_id', profile!.id),
    supabase.from('documents').select('id, transactions!inner(agent_id)', { count: 'exact', head: true }).eq('status', 'pending').eq('transactions.agent_id', profile!.id),
    supabase.from('appointments').select('id, title, type, scheduled_at').eq('agent_id', profile!.id)
      .gte('scheduled_at', todayStart.toISOString()).lte('scheduled_at', todayEnd.toISOString()).order('scheduled_at'),
  ]);

  const active = (transactions ?? []).filter((t) => t.current_stage !== 'Closed').length;
  const followUpsDue = (transactions ?? []).filter((t) => getLeadTemperature(t.last_contacted_at, t.is_dead) === 'hot').length;
  const stageCounts = PIPELINE_STAGES.map((stage) => ({
    stage,
    count: (transactions ?? []).filter((t) => t.current_stage === stage).length,
  }));
  const maxCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const tiles = [
    { label: 'New leads', value: newLeadsCount ?? 0, border: 'border-l-brick' },
    { label: 'Active transactions', value: active, border: 'border-l-sand' },
    { label: 'Pending docs', value: pendingDocsCount ?? 0, border: 'border-l-slate' },
    { label: 'Follow-ups due', value: followUpsDue, border: 'border-l-navy' },
  ];

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h1 className="font-serif text-[28px] text-navy">Good day, {profile?.name.split(' ')[0]}</h1>
        <span className="text-sm text-navy/60">{new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
      </div>
      <div className="mt-3 h-px w-full bg-sand" />

      <p className="mt-8 text-xs font-medium uppercase tracking-wide text-navy/50">Critical Today</p>
      <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className={`rounded-md border border-stone border-l-[3px] ${tile.border} p-4`}>
            <div className="font-serif text-[28px] text-navy">{tile.value}</div>
            <div className="mt-0.5 text-xs text-navy/60">{tile.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-navy/50">Today&apos;s Agenda</p>
          {!agenda || agenda.length === 0 ? (
            <p className="text-sm text-stone">Nothing scheduled today.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {agenda.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-md border border-stone px-4 py-3">
                  <span className={`rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${TYPE_BADGE[a.type] ?? 'bg-stone/40 text-navy'}`}>{a.type}</span>
                  <span className="flex-1 text-sm text-navy">
                    {new Date(a.scheduled_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} · {a.title}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-navy/50">Pipeline Snapshot</p>
          <div className="flex flex-col gap-2">
            {stageCounts.map((s) => (
              <div key={s.stage} className="flex items-center gap-2.5">
                <span className="w-28 flex-shrink-0 text-xs text-navy/70">{s.stage}</span>
                <span className="relative h-2 flex-1 rounded bg-cream">
                  <span className="absolute inset-y-0 left-0 rounded bg-sand" style={{ width: `${(s.count / maxCount) * 100}%` }} />
                </span>
                <span className="w-4 text-xs text-navy">{s.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
