import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createServerClient } from '@/lib/supabase/server';
import { getLeadTemperature } from '@/lib/lead-temperature';
import { NotesSection } from '@/components/dashboard/NotesSection';
import { LeadQualitySelect } from '@/components/dashboard/LeadQualitySelect';

const TEMP_BADGE: Record<string, string> = {
  hot: 'bg-brick/15 text-brick',
  warm: 'bg-sand/25 text-navy',
  cold: 'bg-slate/15 text-slate',
};

const DOC_STATUS_STYLE: Record<string, string> = {
  verified: 'text-sage',
  rejected: 'text-brick',
  pending: 'text-navy/60',
};

const TYPE_LABEL: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent' };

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
    <div className="mx-auto max-w-[640px]">
      <Link href="/dashboard/clients" className="text-sm text-navy/60 underline hover:no-underline">← Back to Clients</Link>
      <div className="mt-3 flex items-center justify-between">
        <h1 className="font-serif text-[28px] text-navy">{clientName}</h1>
        {temperature && (
          <span className={`rounded-full px-3 py-1 text-xs font-medium tracking-wide ${TEMP_BADGE[temperature]}`}>
            {temperature.toUpperCase()}
          </span>
        )}
      </div>
      {(area || TYPE_LABEL[transaction.type as string]) && (
        <p className="mt-0.5 text-sm text-navy/60">{TYPE_LABEL[transaction.type as string] ?? transaction.type} · {area ?? 'Unspecified area'}</p>
      )}
      <div className="mt-3 h-px w-full bg-sand" />
      <Link href={`/dashboard/transactions/${id}`} className="mt-4 inline-block text-sm text-navy underline hover:no-underline">View transaction workspace →</Link>

      <section className="mt-8">
        <h2 className="text-lg font-medium text-navy">Contact & Transaction</h2>
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-navy/50">Email</p>
            <p className="mt-1 text-navy">{clientEmail ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-navy/50">Phone</p>
            <p className="mt-1 text-navy">{clientPhone ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-navy/50">Stage</p>
            <p className="mt-1 text-navy">{transaction.current_stage}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-navy/50">Assigned</p>
            <p className="mt-1 text-navy">{new Date(transaction.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</p>
          </div>
          <LeadQualitySelect transactionId={id} quality={transaction.lead_quality} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-medium text-navy">Documents</h2>
        {!documents || documents.length === 0 ? (
          <p className="mt-3 text-sm text-stone">No documents uploaded yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {documents.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between border-b border-stone pb-2 text-sm">
                <span className="text-navy">
                  {doc.name} <span className={DOC_STATUS_STYLE[doc.status] ?? 'text-navy/60'}>({doc.status})</span>
                </span>
                {doc.file_ref && (
                  <a href={doc.file_ref} className="text-navy underline hover:no-underline">Download</a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-medium text-navy">Notes</h2>
        <NotesSection
          transactionId={id}
          notes={(notes ?? []).map((n) => ({
            id: n.id,
            body: n.body,
            createdAt: n.created_at,
            authorName: (n.profiles as unknown as { name: string } | null)?.name ?? null,
          }))}
        />
      </section>
    </div>
  );
}
