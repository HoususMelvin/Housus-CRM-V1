import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createServerClient } from '@/lib/supabase/server';
import {
  classifyFollowUpUrgency,
  computeFollowUpQueue,
  getDaysSinceContact,
} from '@/lib/follow-ups';
import { PIPELINE_STAGES } from '@/lib/pipeline';

export const dynamic = 'force-dynamic';

function formatMYR(amount: number) {
  return `RM ${amount.toLocaleString('en-MY')}`;
}

function formatDate(iso: string | null) {
  if (!iso) return 'Never';
  return new Date(iso).toLocaleDateString('en-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-MY', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type UsageLevel = 'active' | 'light' | 'unused';

function UsageBadge({ level }: { level: UsageLevel }) {
  const styles: Record<UsageLevel, string> = {
    active: 'bg-emerald-900/12 text-emerald-900',
    light: 'bg-amber-900/12 text-amber-900',
    unused: 'bg-bone text-onyx/55 hairline-border',
  };
  const labels: Record<UsageLevel, string> = {
    active: 'Actively Used',
    light: 'Light Use',
    unused: 'Not Used Yet',
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 micro-label text-[8px] ${styles[level]}`}>
      {labels[level]}
    </span>
  );
}

export default async function AdminAgentActivityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerClient();

  const { data: agent } = await supabase
    .from('profiles')
    .select('id, name, email, phone, role, status, created_at')
    .eq('id', id)
    .maybeSingle();

  if (!agent) {
    notFound();
  }

  const [
    { data: details },
    { data: txRows },
    { data: reqRows },
    { data: noteRows },
    { data: apptRows },
    { data: allocatedProjects },
  ] = await Promise.all([
    supabase
      .from('agent_details')
      .select('ren_number, coverage_areas, specialties, rating, assignments_count, bio')
      .eq('profile_id', id)
      .maybeSingle(),
    supabase
      .from('transactions')
      .select(
        'id, type, current_stage, deal_value, last_contacted_at, is_dead, client_name, client_phone, client_interest, created_at, requests(client_name, preferred_location, properties(title, area))',
      )
      .eq('agent_id', id)
      .order('last_contacted_at', { ascending: true }),
    supabase
      .from('requests')
      .select('id, client_name, transaction_type, preferred_location, status, sla_deadline, created_at, properties(title)')
      .eq('assigned_agent_id', id)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('notes')
      .select('id, transaction_id, body, created_at')
      .eq('author_id', id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('appointments')
      .select('id, title, type, scheduled_at, created_at')
      .eq('agent_id', id)
      .order('scheduled_at', { ascending: false })
      .limit(50),
    supabase
      .from('project_agents')
      .select('property_id, properties(title, area)')
      .eq('agent_id', id),
  ]);

  const txList = txRows ?? [];
  const txIds = txList.map((t) => t.id as string);

  const [{ data: docRows }, { data: activityRows }] = await Promise.all([
    txIds.length > 0
      ? supabase
          .from('documents')
          .select('id, transaction_id, status, created_at')
          .in('transaction_id', txIds)
      : Promise.resolve({ data: [] }),
    txIds.length > 0
      ? supabase
          .from('activity_log')
          .select('id, entity_id, event, created_at')
          .eq('entity_type', 'transaction')
          .in('entity_id', txIds)
          .order('created_at', { ascending: false })
          .limit(30)
      : Promise.resolve({ data: [] }),
  ]);

  const now = new Date();

  const normalizedDeals = txList.map((t) => {
    const req = t.requests as unknown as {
      client_name: string | null;
      preferred_location: string | null;
      properties: { title: string | null; area: string | null } | null;
    } | null;
    const clientName = (t.client_name as string | null) || req?.client_name || 'Client';
    const propertyTitle =
      req?.properties?.title ||
      (t.client_interest as string | null) ||
      req?.preferred_location ||
      'Property Enquiry';
    const daysSinceContact = getDaysSinceContact(t.last_contacted_at as string, now);
    return {
      id: t.id as string,
      clientName,
      clientPhone: (t.client_phone as string | null) ?? null,
      propertyTitle,
      currentStage: t.current_stage as string,
      dealValue: Number(t.deal_value ?? 0),
      lastContactedAt: t.last_contacted_at as string,
      daysSinceContact,
      urgency: classifyFollowUpUrgency(daysSinceContact),
      isDead: Boolean(t.is_dead),
    };
  });

  const activeDeals = normalizedDeals.filter((d) => !d.isDead && d.currentStage !== 'Closed');
  const closedDeals = normalizedDeals.filter((d) => !d.isDead && d.currentStage === 'Closed');
  const activeVolume = activeDeals.reduce((sum, d) => sum + d.dealValue, 0);

  const followUpQueue = computeFollowUpQueue(
    normalizedDeals.map((d) => ({
      id: d.id,
      clientName: d.clientName,
      propertyTitle: d.propertyTitle,
      currentStage: d.currentStage,
      lastContactedAt: d.lastContactedAt,
      isDead: d.isDead,
    })),
    now,
    50,
  );
  const outstandingFollowUps = followUpQueue.filter((f) => f.urgency !== 'on_track');
  const overdueCount = outstandingFollowUps.filter((f) => f.urgency === 'overdue').length;

  const pendingRequests = (reqRows ?? []).filter((r) => r.status === 'assigned');
  const acceptedRequests = (reqRows ?? []).filter((r) => r.status === 'selected' || r.status === 'closed');

  const notes = noteRows ?? [];
  const appointments = apptRows ?? [];
  const upcomingAppointments = appointments.filter((a) => new Date(a.scheduled_at as string) >= now);
  const docs = docRows ?? [];
  const activities = activityRows ?? [];
  const stageMoves = activities.filter((a) => (a.event as string).startsWith('Moved to '));

  const coverageAreas = (details?.coverage_areas as string[] | null) ?? [];
  const projectNames = (allocatedProjects ?? [])
    .map((p) => (p.properties as unknown as { title: string | null } | null)?.title)
    .filter((t): t is string => Boolean(t));

  const profileFieldsDone = [
    Boolean(agent.phone),
    Boolean(details?.ren_number),
    coverageAreas.length > 0,
    Boolean(details?.bio),
  ].filter(Boolean).length;

  const systemModules: Array<{
    name: string;
    metric: string;
    detail: string;
    lastUsed: string | null;
    level: UsageLevel;
  }> = [
    {
      name: 'Pipeline Progression',
      metric: `${stageMoves.length} stage moves`,
      detail: `${activeDeals.length} active · ${closedDeals.length} closed deals`,
      lastUsed: (stageMoves[0]?.created_at as string | undefined) ?? null,
      level: stageMoves.length >= 3 ? 'active' : stageMoves.length > 0 || activeDeals.length > 0 ? 'light' : 'unused',
    },
    {
      name: 'Interaction Notes',
      metric: `${notes.length} notes logged`,
      detail: notes.length > 0 ? 'Updating client touchpoints' : 'No client notes recorded',
      lastUsed: (notes[0]?.created_at as string | undefined) ?? null,
      level: notes.length >= 3 ? 'active' : notes.length > 0 ? 'light' : 'unused',
    },
    {
      name: 'Viewings Calendar',
      metric: `${appointments.length} scheduled`,
      detail: `${upcomingAppointments.length} upcoming appointments`,
      lastUsed: (appointments[0]?.created_at as string | undefined) ?? null,
      level: appointments.length >= 2 ? 'active' : appointments.length > 0 ? 'light' : 'unused',
    },
    {
      name: 'Incoming Requests',
      metric: `${acceptedRequests.length} accepted`,
      detail: `${pendingRequests.length} awaiting response`,
      lastUsed: (reqRows?.[0]?.created_at as string | undefined) ?? null,
      level: acceptedRequests.length >= 2 ? 'active' : acceptedRequests.length > 0 ? 'light' : 'unused',
    },
    {
      name: 'Deal Checklists & Docs',
      metric: `${docs.length} documents`,
      detail: `${docs.filter((d) => d.status === 'verified').length} verified`,
      lastUsed: (docs[0]?.created_at as string | undefined) ?? null,
      level: docs.length >= 2 ? 'active' : docs.length > 0 ? 'light' : 'unused',
    },
    {
      name: 'Profile & Coverage',
      metric: `${profileFieldsDone}/4 completed`,
      detail: coverageAreas.length > 0 ? coverageAreas.join(', ') : 'No coverage areas set',
      lastUsed: agent.created_at as string | null,
      level: profileFieldsDone >= 3 ? 'active' : profileFieldsDone > 0 ? 'light' : 'unused',
    },
  ];

  const stageCounts = PIPELINE_STAGES.map((stage) => ({
    stage,
    count: activeDeals.filter((d) => d.currentStage === stage).length,
  }));

  return (
    <div className="space-y-8">
      {/* BACK + ADVISOR HEADER */}
      <div className="space-y-4">
        <Link
          href="/admin/agents"
          className="inline-flex items-center gap-1.5 micro-label text-[9px] text-oxblood hover:underline"
        >
          ← Back to Advisor Roster
        </Link>

        <section className="rounded-2xl bg-mahogany p-7 text-[#E8DED2] shadow-editorial sm:p-9">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="micro-label text-[9px] text-taupe">
                Founder Activity View · {agent.role} · {agent.status}
              </span>
              <h1 className="mt-2 font-serif text-3xl text-[#E8DED2] sm:text-4xl">
                {agent.name}
              </h1>
              <p className="mt-1.5 text-xs text-[#E8DED2]/75">
                {agent.email}
                {agent.phone ? ` · ${agent.phone}` : ''}
                {details?.ren_number ? ` · ${details.ren_number}` : ''}
              </p>
              {projectNames.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="micro-label text-[8px] text-taupe">Allocated Projects:</span>
                  {projectNames.map((name) => (
                    <span
                      key={name}
                      className="rounded-full border border-taupe/30 bg-onyx/35 px-2.5 py-0.5 text-[11px] text-[#E8DED2]"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <span className="rounded-full border border-taupe/30 bg-onyx/40 px-4 py-1.5 micro-label text-[9px] text-[#E8DED2]">
                {details?.assignments_count ?? 0} Total Assignments
              </span>
              <span className="rounded-full border border-taupe/30 bg-onyx/40 px-4 py-1.5 micro-label text-[9px] text-[#E8DED2]">
                Rating {Number(details?.rating ?? 5).toFixed(1)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* 4 KPI CARDS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl bg-alabaster/95 p-5 shadow-editorial hairline-border">
          <span className="micro-label text-[9px] text-onyx/60">Active Leads</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-serif text-3xl tabular-nums text-onyx">{activeDeals.length}</span>
            <span className="text-xs text-onyx/55">{closedDeals.length} closed</span>
          </div>
          <p className="mt-2 pt-2 text-xs text-onyx/65 hairline-t">
            {formatMYR(activeVolume)} active volume
          </p>
        </div>

        <div className="rounded-xl bg-alabaster/95 p-5 shadow-editorial hairline-border">
          <span className="micro-label text-[9px] text-onyx/60">Outstanding Follow-Ups</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`font-serif text-3xl tabular-nums ${
                outstandingFollowUps.length > 0 ? 'text-oxblood' : 'text-onyx'
              }`}
            >
              {outstandingFollowUps.length}
            </span>
            <span className="text-xs text-onyx/55">{overdueCount} overdue (7d+)</span>
          </div>
          <p className="mt-2 pt-2 text-xs text-onyx/65 hairline-t">
            Leads with 3+ days since last contact
          </p>
        </div>

        <div className="rounded-xl bg-alabaster/95 p-5 shadow-editorial hairline-border">
          <span className="micro-label text-[9px] text-onyx/60">Pending Requests</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-serif text-3xl tabular-nums text-onyx">{pendingRequests.length}</span>
            <span className="text-xs text-onyx/55">{acceptedRequests.length} accepted</span>
          </div>
          <p className="mt-2 pt-2 text-xs text-onyx/65 hairline-t">
            Incoming leads awaiting advisor action
          </p>
        </div>

        <div className="rounded-xl bg-alabaster/95 p-5 shadow-editorial hairline-border">
          <span className="micro-label text-[9px] text-onyx/60">Viewings &amp; Touchpoints</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-serif text-3xl tabular-nums text-onyx">{upcomingAppointments.length}</span>
            <span className="text-xs text-onyx/55">upcoming</span>
          </div>
          <p className="mt-2 pt-2 text-xs text-onyx/65 hairline-t">
            {notes.length} notes · {appointments.length} total calendar events
          </p>
        </div>
      </section>

      {/* SYSTEM USAGE BREAKDOWN */}
      <section className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 hairline-b">
          <div>
            <span className="micro-label text-[9px] text-oxblood">CRM Adoption</span>
            <h2 className="mt-0.5 font-serif text-xl text-onyx">System Usage Breakdown</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {stageCounts
              .filter((s) => s.stage !== 'Closed')
              .map((s) => (
                <span
                  key={s.stage}
                  className="rounded-full bg-bone px-2.5 py-1 text-[10px] text-onyx/75 hairline-border"
                >
                  {s.stage}: <strong className="text-onyx">{s.count}</strong>
                </span>
              ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {systemModules.map((mod) => (
            <div key={mod.name} className="rounded-xl bg-bone/60 p-4 hairline-border">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-medium text-onyx">{mod.name}</h3>
                <UsageBadge level={mod.level} />
              </div>
              <p className="mt-2 font-serif text-xl text-onyx">{mod.metric}</p>
              <p className="mt-0.5 text-xs text-onyx/65">{mod.detail}</p>
              <p className="mt-2 pt-2 text-[11px] text-onyx/55 hairline-t">
                Last used: {formatDate(mod.lastUsed)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* OUTSTANDING FOLLOW-UPS */}
      {outstandingFollowUps.length > 0 && (
        <section className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
          <div className="px-6 py-4 hairline-b">
            <span className="micro-label text-[9px] text-oxblood">Attention Needed</span>
            <h2 className="mt-0.5 font-serif text-xl text-onyx">
              Outstanding Follow-Ups ({outstandingFollowUps.length})
            </h2>
          </div>
          <div className="divide-y divide-line">
            {outstandingFollowUps.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-xs">
                <div>
                  <p className="font-medium text-onyx">{item.title}</p>
                  <p className="mt-0.5 text-onyx/65">{item.recommendedAction}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-bone px-2.5 py-0.5 micro-label text-[8px] text-onyx hairline-border">
                    {item.stage}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 micro-label text-[8px] ${
                      item.urgency === 'overdue'
                        ? 'bg-oxblood text-[#E8DED2]'
                        : 'bg-amber-900/12 text-amber-900'
                    }`}
                  >
                    {item.tag}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ACTIVE LEADS TABLE */}
      <section className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
        <div className="px-6 py-4 hairline-b">
          <span className="micro-label text-[9px] text-oxblood">Pipeline Oversight</span>
          <h2 className="mt-0.5 font-serif text-xl text-onyx">
            Active Leads &amp; Last Contacted ({activeDeals.length})
          </h2>
        </div>

        {activeDeals.length === 0 ? (
          <p className="px-6 py-6 text-xs text-onyx/60">No active leads in this advisor’s pipeline yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-bone/50 text-onyx/65 hairline-b">
                  <th className="px-5 py-3 micro-label text-[9px]">Client</th>
                  <th className="px-5 py-3 micro-label text-[9px]">Property / Interest</th>
                  <th className="px-5 py-3 micro-label text-[9px]">Stage</th>
                  <th className="px-5 py-3 micro-label text-[9px]">Deal Value</th>
                  <th className="px-5 py-3 micro-label text-[9px]">Last Contacted</th>
                  <th className="px-5 py-3 micro-label text-[9px]">Follow-Up Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {activeDeals.map((d) => (
                  <tr key={d.id} className="hover:bg-bone/45">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-onyx">{d.clientName}</div>
                      {d.clientPhone && <div className="text-[11px] text-onyx/55">{d.clientPhone}</div>}
                    </td>
                    <td className="px-5 py-3.5 text-onyx/80">{d.propertyTitle}</td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full bg-bone px-2.5 py-0.5 micro-label text-[8px] text-onyx hairline-border">
                        {d.currentStage}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-onyx">
                      {d.dealValue > 0 ? formatMYR(d.dealValue) : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-onyx/75">
                      <div>{formatDate(d.lastContactedAt)}</div>
                      <div className="text-[11px] text-onyx/50">
                        {d.daysSinceContact === 0 ? 'Today' : `${d.daysSinceContact}d ago`}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {d.urgency === 'overdue' ? (
                        <span className="rounded-full bg-oxblood px-2.5 py-0.5 micro-label text-[8px] text-[#E8DED2]">
                          Overdue ({d.daysSinceContact}d)
                        </span>
                      ) : d.urgency === 'due_soon' ? (
                        <span className="rounded-full bg-amber-900/12 px-2.5 py-0.5 micro-label text-[8px] text-amber-900">
                          Quiet ({d.daysSinceContact}d)
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-900/10 px-2.5 py-0.5 micro-label text-[8px] text-emerald-900">
                          On Track
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* PENDING REQUESTS + RECENT ACTIVITY */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
          <div className="px-6 py-4 hairline-b">
            <h2 className="font-serif text-xl text-onyx">
              Pending Incoming Requests ({pendingRequests.length})
            </h2>
          </div>
          {pendingRequests.length === 0 ? (
            <p className="px-6 py-6 text-xs text-onyx/60">No pending requests awaiting acceptance.</p>
          ) : (
            <div className="divide-y divide-line">
              {pendingRequests.map((r) => {
                const propTitle = (r.properties as unknown as { title: string | null } | null)?.title;
                return (
                  <div key={r.id as string} className="flex items-center justify-between gap-3 px-6 py-3.5 text-xs">
                    <div>
                      <p className="font-medium text-onyx">
                        {(r.client_name as string | null) ?? 'Client'} — {propTitle ?? (r.preferred_location as string | null) ?? 'General Enquiry'}
                      </p>
                      <p className="mt-0.5 text-onyx/60">
                        SLA deadline: {formatDateTime(r.sla_deadline as string | null)}
                      </p>
                    </div>
                    <span className="rounded-full bg-bone px-2.5 py-0.5 micro-label text-[8px] text-onyx hairline-border">
                      {r.status as string}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
          <div className="px-6 py-4 hairline-b">
            <h2 className="font-serif text-xl text-onyx">Recent Interaction Notes &amp; Activity</h2>
          </div>
          {notes.length === 0 && activities.length === 0 ? (
            <p className="px-6 py-6 text-xs text-onyx/60">No notes or pipeline events logged yet.</p>
          ) : (
            <div className="divide-y divide-line">
              {[
                ...notes.slice(0, 6).map((n) => ({
                  id: `note-${n.id as string}`,
                  label: 'Note',
                  body: n.body as string,
                  at: n.created_at as string,
                })),
                ...activities.slice(0, 6).map((a) => ({
                  id: `act-${a.id as string}`,
                  label: 'Pipeline',
                  body: a.event as string,
                  at: a.created_at as string,
                })),
              ]
                .sort((a, b) => (b.at > a.at ? 1 : -1))
                .slice(0, 8)
                .map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-3 px-6 py-3.5 text-xs">
                    <div>
                      <span className="mr-2 rounded bg-bone px-1.5 py-0.5 micro-label text-[8px] text-oxblood hairline-border">
                        {item.label}
                      </span>
                      <span className="text-onyx/85">{item.body}</span>
                    </div>
                    <span className="shrink-0 text-[11px] text-onyx/50">{formatDateTime(item.at)}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
