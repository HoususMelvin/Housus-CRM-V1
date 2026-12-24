import Link from 'next/link';
import { getCurrentProfile } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase/server';
import { ArchedDoorEmblem } from '@/components/dashboard/HoususEmblems';

export const dynamic = 'force-dynamic';

function formatMYR(amount: number) {
  return `RM ${amount.toLocaleString('en-MY')}`;
}

export default async function AdminExecutiveDeskPage() {
  const profile = await getCurrentProfile();
  const supabase = await createServerClient();

  const [
    { data: profiles },
    { data: transactions },
    { count: pendingLeadsCount },
    { count: newCareersCount },
    { data: properties },
    { data: slaSetting },
  ] = await Promise.all([
    supabase.from('profiles').select('id, name, role, status').order('name'),
    supabase
      .from('transactions')
      .select(
        'id, client_name, client_interest, current_stage, deal_value, is_dead, agent_id, created_at, profiles(name), requests(client_name, preferred_location, properties(title, area, price))',
      )
      .order('created_at', { ascending: false })
      .limit(40),
    supabase.from('requests').select('id', { count: 'exact', head: true }).eq('status', 'pending_assignment'),
    supabase.from('career_applications').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('properties').select('id, verification_status, is_exclusive'),
    supabase.from('settings').select('value').eq('key', 'sla_hours').maybeSingle(),
  ]);

  const firstName = profile?.name?.split(' ')[0] || 'Principal';
  const activeAdvisors = (profiles ?? []).filter((p) => p.status === 'active');
  const totalRoster = (profiles ?? []).length;

  const activeDeals = (transactions ?? []).filter((t) => !t.is_dead && t.current_stage !== 'Closed');
  const pipelineVolume = activeDeals.reduce((sum, t) => {
    const req = t.requests as unknown as { properties?: { price?: number | null } | null } | null;
    return sum + Number(t.deal_value ?? req?.properties?.price ?? 0);
  }, 0);

  const verifiedListings = (properties ?? []).filter((p) => p.verification_status === 'verified').length;
  const exclusiveListings = (properties ?? []).filter((p) => p.is_exclusive).length;
  const slaHours = Number(slaSetting?.value ?? 2);

  const triageTotal = (pendingLeadsCount ?? 0) + (newCareersCount ?? 0);
  const recentDeals = (transactions ?? []).slice(0, 8);

  return (
    <div className="space-y-8">
      {/* EXECUTIVE HERO CARD */}
      <section className="relative overflow-hidden rounded-2xl bg-mahogany p-8 text-[#E8DED2] shadow-editorial sm:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-10 right-6 opacity-15 sm:right-10"
        >
          <ArchedDoorEmblem className="h-64 w-52 text-[#E8DED2] sm:h-72 sm:w-60" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="micro-label text-[10px] text-taupe">
              Housus Executive Command · Kuala Lumpur
            </span>
            <h1 className="mt-2.5 font-serif text-4xl leading-tight text-[#E8DED2] sm:text-5xl">
              Welcome back, {firstName}.
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-taupe/30 bg-onyx/40 px-4 py-2 micro-label text-[9px] text-[#E8DED2]">
              {activeAdvisors.length} Active Advisors
            </span>
            <span className="rounded-full border border-taupe/30 bg-onyx/40 px-4 py-2 micro-label text-[9px] text-[#E8DED2]">
              {slaHours}h SLA Window
            </span>
            <Link
              href="/admin/agents"
              className="rounded-full bg-bone px-5 py-2 micro-label text-[9px] text-mahogany transition hover:bg-alabaster"
            >
              Invite Advisor →
            </Link>
          </div>
        </div>
      </section>

      {/* 4 ALL-CLICKABLE EXECUTIVE KPI CARDS */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/admin/leads"
          className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] rounded-xl bg-alabaster/90 p-6 shadow-editorial hairline-border transition hover:border-oxblood/55"
        >
          <div className="flex items-center justify-between">
            <span className="micro-label whitespace-nowrap text-onyx/60">Priority Triage</span>
            <span className="micro-label text-[8px] text-oxblood group-hover:underline">Triage →</span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-serif text-3xl font-medium tabular-nums text-oxblood sm:text-4xl">
              {triageTotal}
            </span>
            <span className="text-xs text-onyx/55">Awaiting Review</span>
          </div>
          <div className="mt-3 pt-3 text-xs text-onyx/65 hairline-t">
            {pendingLeadsCount ?? 0} unassigned leads · {newCareersCount ?? 0} new applicants
          </div>
        </Link>

        <Link
          href="#pipeline-movements"
          className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] rounded-xl bg-alabaster/90 p-6 shadow-editorial hairline-border transition hover:border-oxblood/55"
        >
          <div className="flex items-center justify-between">
            <span className="micro-label whitespace-nowrap text-onyx/60">Brokerage Pipeline</span>
            <span className="micro-label text-[8px] text-oxblood group-hover:underline">Inspect →</span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-serif text-3xl font-medium tabular-nums text-onyx sm:text-4xl">
              {activeDeals.length}
            </span>
            <span className="text-xs text-onyx/55">Active Deals</span>
          </div>
          <div className="mt-3 pt-3 text-xs text-onyx/65 hairline-t">
            <strong className="font-medium tabular-nums text-onyx">{formatMYR(pipelineVolume)}</strong> total volume
          </div>
        </Link>

        <Link
          href="/admin/agents"
          className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] rounded-xl bg-alabaster/90 p-6 shadow-editorial hairline-border transition hover:border-oxblood/55"
        >
          <div className="flex items-center justify-between">
            <span className="micro-label whitespace-nowrap text-onyx/60">Advisor Roster</span>
            <span className="micro-label text-[8px] text-oxblood group-hover:underline">Roster →</span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-serif text-3xl font-medium tabular-nums text-onyx sm:text-4xl">
              {activeAdvisors.length}
            </span>
            <span className="text-xs text-onyx/55">Routing Active</span>
          </div>
          <div className="mt-3 pt-3 text-xs text-onyx/65 hairline-t">
            {totalRoster} total profiles in directory
          </div>
        </Link>

        <Link
          href="/admin/listings"
          className="group grid grid-rows-[1.5rem_3.5rem_minmax(0,1fr)] rounded-xl bg-alabaster/90 p-6 shadow-editorial hairline-border transition hover:border-oxblood/55"
        >
          <div className="flex items-center justify-between">
            <span className="micro-label whitespace-nowrap text-onyx/60">Exclusive Portfolio</span>
            <span className="micro-label text-[8px] text-oxblood group-hover:underline">Manage →</span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-serif text-3xl font-medium tabular-nums text-onyx sm:text-4xl">
              {verifiedListings}
            </span>
            <span className="text-xs text-onyx/55">Verified</span>
          </div>
          <div className="mt-3 pt-3 text-xs text-onyx/65 hairline-t">
            {exclusiveListings} exclusive mandates active
          </div>
        </Link>
      </section>

      {/* TWO-COLUMN EXECUTIVE WORKSPACE */}
      <section className="grid grid-cols-1 gap-7 xl:grid-cols-12">
        {/* LEFT: LIVE BROKERAGE PULSE (WITH CLICKABLE DEAL & ADVISOR DRILL-DOWNS) */}
        <div id="pipeline-movements" className="space-y-6 xl:col-span-7">
          <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
            <div className="flex items-center justify-between px-6 py-4 hairline-b">
              <div>
                <span className="micro-label text-[9px] text-oxblood">Live Brokerage Activity</span>
                <h2 className="mt-0.5 font-serif text-xl text-onyx">Recent Pipeline Movements</h2>
              </div>
              <Link href="/admin/agents" className="micro-label text-[9px] text-oxblood hover:underline">
                By Advisor →
              </Link>
            </div>

            {recentDeals.length === 0 ? (
              <p className="px-6 py-6 text-xs text-onyx/60">No transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-line">
                {recentDeals.map((deal) => {
                  const agentName = (deal.profiles as unknown as { name: string } | null)?.name ?? 'Advisor';
                  const req = deal.requests as unknown as {
                    client_name?: string | null;
                    preferred_location?: string | null;
                    properties?: { title?: string | null; area?: string | null; price?: number | null } | null;
                  } | null;
                  const clientLabel = (deal.client_name as string | null) || req?.client_name || 'Client';
                  const propLabel =
                    req?.properties?.title ||
                    (deal.client_interest as string | null) ||
                    req?.preferred_location ||
                    'Property Enquiry';
                  const val = Number(deal.deal_value ?? req?.properties?.price ?? 0);
                  const agentId = deal.agent_id as string | null;

                  return (
                    <div
                      key={deal.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs transition hover:bg-bone/45"
                    >
                      <div>
                        <Link
                          href={`/dashboard/clients/${deal.id}`}
                          className="font-medium text-onyx hover:text-oxblood hover:underline"
                        >
                          {clientLabel} — {propLabel}
                        </Link>
                        <p className="mt-0.5 text-onyx/60">
                          Advisor:{' '}
                          {agentId ? (
                            <Link
                              href={`/admin/agents/${agentId}`}
                              className="font-medium text-onyx/80 hover:text-oxblood hover:underline"
                            >
                              {agentName}
                            </Link>
                          ) : (
                            agentName
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {val > 0 && (
                          <span className="tabular-nums font-medium text-onyx">{formatMYR(val)}</span>
                        )}
                        <span className="rounded-full bg-bone px-2.5 py-1 micro-label text-[9px] text-onyx hairline-border">
                          {deal.current_stage}
                        </span>
                        <Link
                          href={`/dashboard/clients/${deal.id}`}
                          className="micro-label text-[8px] text-oxblood hover:underline"
                        >
                          Open →
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: ACTIVE DESK & EXECUTIVE SHORTCUTS */}
        <div className="space-y-6 xl:col-span-5">
          <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
            <div className="flex items-center justify-between pb-4 hairline-b">
              <div>
                <span className="micro-label text-[9px] text-oxblood">Live Routing Desk</span>
                <h2 className="mt-0.5 font-serif text-xl text-onyx">Active Advisors</h2>
              </div>
              <Link href="/admin/agents" className="micro-label text-[9px] text-oxblood hover:underline">
                Full Roster ({totalRoster}) →
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {activeAdvisors.length === 0 ? (
                <p className="text-xs text-onyx/60">No advisors set to active routing yet.</p>
              ) : (
                activeAdvisors.slice(0, 8).map((a) => (
                  <Link
                    key={a.id}
                    href={`/admin/agents/${a.id}`}
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition hover:bg-bone/70"
                  >
                    <span className="font-medium text-onyx hover:text-oxblood">{a.name}</span>
                    <span className="rounded-full bg-bone px-2.5 py-0.5 micro-label text-[8px] text-onyx/75 hairline-border">
                      {a.role} · Inspect →
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
            <span className="micro-label text-[9px] text-oxblood">Executive Controls</span>
            <div className="mt-4 grid grid-cols-1 gap-2.5">
              <Link
                href="/admin/agents"
                className="flex items-center justify-between rounded-lg bg-bone/75 px-4 py-3 text-xs font-medium text-onyx hairline-border transition hover:border-oxblood"
              >
                <span>Onboard &amp; Invite New Advisor</span>
                <span className="text-oxblood">→</span>
              </Link>
              <Link
                href="/admin/leads"
                className="flex items-center justify-between rounded-lg bg-bone/75 px-4 py-3 text-xs font-medium text-onyx hairline-border transition hover:border-oxblood"
              >
                <span>Review Unassigned Leads &amp; Careers</span>
                <span className="text-oxblood">→</span>
              </Link>
              <Link
                href="/admin/listings"
                className="flex items-center justify-between rounded-lg bg-bone/75 px-4 py-3 text-xs font-medium text-onyx hairline-border transition hover:border-oxblood"
              >
                <span>Verify Listings &amp; Project Rotation Pools</span>
                <span className="text-oxblood">→</span>
              </Link>
              <Link
                href="/admin/settings"
                className="flex items-center justify-between rounded-lg bg-bone/75 px-4 py-3 text-xs font-medium text-onyx hairline-border transition hover:border-oxblood"
              >
                <span>Configure SLA &amp; Routing Weights</span>
                <span className="text-oxblood">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
