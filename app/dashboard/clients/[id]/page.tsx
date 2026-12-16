import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createServerClient } from '@/lib/supabase/server';
import { getLeadTemperature } from '@/lib/lead-temperature';
import { NotesSection } from '@/components/dashboard/NotesSection';
import { LeadQualitySelect } from '@/components/dashboard/LeadQualitySelect';

const TEMP_BADGE: Record<string, string> = {
  hot: 'bg-oxblood text-[#E8DED2]',
  warm: 'bg-taupe/30 text-onyx',
  cold: 'bg-bone text-onyx/70 hairline-border',
};

const DOC_STATUS_STYLE: Record<string, string> = {
  verified: 'text-emerald-800',
  rejected: 'text-oxblood',
  pending: 'text-onyx/60',
};

const TYPE_LABEL: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent', property_management: 'Property Mgmt' };

export default async function ClientRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerClient();

  const { data: transaction } = await supabase
    .from('transactions')
    .select(`
      id, last_contacted_at, is_dead, current_stage, type, created_at, lead_quality,
      client_name, client_email, client_phone, client_interest,
      requests(client_name, client_email, client_phone, preferred_location, properties(area))
    `)
    .eq('id', id)
    .single();
  if (!transaction) notFound();

  const request = transaction.requests as unknown as {
    client_name: string | null; client_email: string | null; client_phone: string | null;
    preferred_location: string | null; properties: { area: string } | null;
  } | null;
  const clientName = request?.client_name ?? transaction.client_name ?? 'Client';
  const clientEmail = request?.client_email ?? transaction.client_email;
  const clientPhone = request?.client_phone ?? transaction.client_phone;
  const area = request?.properties?.area ?? request?.preferred_location ?? transaction.client_interest;
  const temperature = getLeadTemperature(transaction.last_contacted_at, transaction.is_dead);

  const [{ data: documents }, { data: notes }] = await Promise.all([
    supabase.from('documents').select('id, name, status, file_ref').eq('transaction_id', id).order('created_at', { ascending: false }),
    supabase.from('notes').select('id, body, created_at, author_id, profiles(name)').eq('transaction_id', id).order('created_at', { ascending: false }),
  ]);

  return (
    <div className="paper-texture min-h-screen bg-bone text-onyx">
      <header className="sticky top-0 z-20 border-b border-taupe/20 bg-mahogany px-5 py-4 text-[#E8DED2] sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <Link href="/dashboard/clients" className="micro-label text-[10px] text-taupe hover:text-[#E8DED2]">
            ← Back to Agent Desk
          </Link>
          <Link href={`/dashboard/transactions/${id}`} className="micro-label text-[10px] text-[#E8DED2] hover:underline">
            Open Transaction Workspace →
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-6 px-5 py-8 sm:px-8">
        <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="micro-label text-oxblood">Client Dossier</span>
              <h1 className="mt-1 font-serif text-3xl text-onyx">{clientName}</h1>
              {(area || TYPE_LABEL[transaction.type as string]) && (
                <p className="mt-1 text-sm text-onyx/65">
                  {TYPE_LABEL[transaction.type as string] ?? transaction.type} · {area ?? 'Unspecified area'}
                </p>
              )}
            </div>
            {temperature && (
              <span className={`rounded-full px-3.5 py-1.5 micro-label text-[9px] ${TEMP_BADGE[temperature]}`}>
                {temperature.toUpperCase()}
              </span>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-6 pt-5 text-sm hairline-t sm:grid-cols-4">
            <div>
              <p className="micro-label text-[9px] text-onyx/55">Email</p>
              <p className="mt-1 break-all text-onyx">{clientEmail ?? '—'}</p>
            </div>
            <div>
              <p className="micro-label text-[9px] text-onyx/55">Phone</p>
              <p className="mt-1 text-onyx">{clientPhone ?? '—'}</p>
            </div>
            <div>
              <p className="micro-label text-[9px] text-onyx/55">Stage</p>
              <p className="mt-1 font-medium text-oxblood">{transaction.current_stage}</p>
            </div>
            <div>
              <p className="micro-label text-[9px] text-onyx/55">Assigned</p>
              <p className="mt-1 text-onyx">
                {new Date(transaction.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="mt-5 pt-5 hairline-t">
            <LeadQualitySelect transactionId={id} quality={transaction.lead_quality} />
          </div>
        </div>

        <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
          <h2 className="font-serif text-xl text-onyx">Documents</h2>
          {!documents || documents.length === 0 ? (
            <p className="mt-3 text-xs text-onyx/60">No documents uploaded yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {documents.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-onyx">
                    {doc.name}{' '}
                    <span className={`text-xs ${DOC_STATUS_STYLE[doc.status] ?? 'text-onyx/60'}`}>({doc.status})</span>
                  </span>
                  {doc.file_ref && (
                    <a href={doc.file_ref} className="micro-label text-[9px] text-oxblood hover:underline">
                      Download
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
          <h2 className="mb-4 font-serif text-xl text-onyx">Notes &amp; Follow-Ups</h2>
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
      </div>
    </div>
  );
}
