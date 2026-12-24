import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getCurrentProfile } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase/server';
import { getLeadTemperature } from '@/lib/lead-temperature';
import { toMailtoHref, toTelHref } from '@/lib/contact-links';
import { AgentDetailShell } from '@/components/dashboard/AgentDetailShell';
import { NotesSection } from '@/components/dashboard/NotesSection';
import { LeadQualitySelect } from '@/components/dashboard/LeadQualitySelect';

const DOC_STATUS_STYLE: Record<string, string> = {
  verified: 'bg-emerald-900/12 text-emerald-900',
  rejected: 'bg-oxblood/15 text-oxblood',
  pending: 'bg-bone text-onyx/70 hairline-border',
};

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

export default async function ClientRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [profile, supabase] = await Promise.all([getCurrentProfile(), createServerClient()]);
  if (!profile) notFound();

  const [{ data: agentDetails }, { data: transaction }] = await Promise.all([
    supabase.from('agent_details').select('ren_number, photo_url, coverage_areas').eq('profile_id', profile.id).maybeSingle(),
    supabase
      .from('transactions')
      .select(`
        id, last_contacted_at, is_dead, current_stage, type, created_at, lead_quality,
        client_name, client_email, client_phone, client_interest,
        requests(client_name, client_email, client_phone, preferred_location, properties(title, area))
      `)
      .eq('id', id)
      .single(),
  ]);
  if (!transaction) notFound();

  const request = transaction.requests as unknown as {
    client_name: string | null;
    client_email: string | null;
    client_phone: string | null;
    preferred_location: string | null;
    properties: { title?: string | null; area: string } | null;
  } | null;
  const clientName = transaction.client_name ?? request?.client_name ?? 'Client';
  const clientEmail = transaction.client_email ?? request?.client_email ?? null;
  const clientPhone = transaction.client_phone ?? request?.client_phone ?? null;
  const area =
    request?.properties?.title ??
    transaction.client_interest ??
    request?.properties?.area ??
    request?.preferred_location ??
    'Unspecified property';
  const temperature = getLeadTemperature(transaction.last_contacted_at, transaction.is_dead);

  const [{ data: documents }, { data: notes }] = await Promise.all([
    supabase.from('documents').select('id, name, status, file_ref').eq('transaction_id', id).order('created_at', { ascending: false }),
    supabase.from('notes').select('id, body, created_at, author_id, profiles(name)').eq('transaction_id', id).order('created_at', { ascending: false }),
  ]);

  const areas = (agentDetails?.coverage_areas as string[] | null) ?? [];
  const shellProfile = {
    name: profile.name,
    initials: toInitials(profile.name),
    roleLabel: profile.role === 'admin' ? 'Admin' : profile.role === 'team_lead' ? 'Team Lead' : 'Agent',
    rawRole: profile.role,
    license: [agentDetails?.ren_number || 'Pending REN', areas[0] || 'Kuala Lumpur'].join(' • '),
    photoUrl: (agentDetails?.photo_url as string | null) ?? null,
  };

  const telHref = toTelHref(clientPhone);
  const mailHref = toMailtoHref(clientEmail);

  return (
    <AgentDetailShell
      profile={shellProfile}
      transactionId={id}
      activeView="client"
      clientName={clientName}
      clientPhone={clientPhone}
      clientEmail={clientEmail}
      subtitle={`${TYPE_LABEL[transaction.type as string] ?? transaction.type} · ${area}`}
      stage={transaction.current_stage as string}
      temperature={temperature}
      isArchived={Boolean(transaction.is_dead)}
    >
      {/* CONTACT & QUALIFICATION DETAILS */}
      <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <span className="micro-label text-[9px] text-oxblood">Contact &amp; Qualification</span>
        <div className="mt-4 grid grid-cols-1 gap-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="micro-label text-[8px] text-onyx/55">Email</p>
            {mailHref ? (
              <a href={mailHref} className="mt-1 block break-all font-medium text-oxblood hover:underline">
                {clientEmail}
              </a>
            ) : (
              <p className="mt-1 text-onyx/60">—</p>
            )}
          </div>
          <div>
            <p className="micro-label text-[8px] text-onyx/55">Phone / WhatsApp</p>
            {telHref ? (
              <a href={telHref} className="mt-1 block font-medium text-oxblood hover:underline">
                {clientPhone}
              </a>
            ) : (
              <p className="mt-1 text-onyx/60">—</p>
            )}
          </div>
          <div>
            <p className="micro-label text-[8px] text-onyx/55">Last Contacted</p>
            <p className="mt-1 text-onyx">
              {new Date(transaction.last_contacted_at as string).toLocaleDateString('en-MY', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
          <div>
            <p className="micro-label text-[8px] text-onyx/55">Assigned Date</p>
            <p className="mt-1 text-onyx">
              {new Date(transaction.created_at as string).toLocaleDateString('en-MY', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="mt-5 pt-5 hairline-t">
          <LeadQualitySelect transactionId={id} quality={transaction.lead_quality} />
        </div>
      </div>

      {/* CHECKLIST SUMMARY WITH LINK TO MANAGE */}
      <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="micro-label text-[9px] text-oxblood">Deal Documents</span>
            <h2 className="mt-0.5 font-serif text-xl text-onyx">Checklist Items</h2>
          </div>
          <Link
            href={`/dashboard/transactions/${id}#checklist`}
            className="micro-label text-[9px] text-oxblood hover:underline"
          >
            Manage Checklist &amp; Financials →
          </Link>
        </div>

        {!documents || documents.length === 0 ? (
          <p className="mt-3 text-xs text-onyx/60">No checklist documents added yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {documents.map((doc) => (
              <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                <span className="font-medium text-onyx">{doc.name}</span>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-0.5 micro-label text-[8px] ${DOC_STATUS_STYLE[doc.status] ?? DOC_STATUS_STYLE.pending}`}>
                    {doc.status}
                  </span>
                  {doc.file_ref && (
                    <a
                      href={doc.file_ref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="micro-label text-[9px] text-oxblood hover:underline"
                    >
                      Download ↗
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* INTERACTION NOTES */}
      <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <span className="micro-label text-[9px] text-oxblood">Touchpoint History</span>
        <h2 className="mt-0.5 mb-4 font-serif text-xl text-onyx">Notes &amp; Follow-Ups</h2>
        <NotesSection
          transactionId={id}
          notes={(notes ?? []).map((n) => ({
            id: n.id,
            body: n.body,
            createdAt: n.created_at,
            authorName: (n.profiles as unknown as { name: string } | null)?.name ?? null,
          }))}
        />
      </div>
    </AgentDetailShell>
  );
}
