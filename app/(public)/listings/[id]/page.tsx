import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';
import { CompareToggle } from '@/components/public/CompareToggle';
import { createPublicClient } from '@/lib/supabase/public';
import { formatPrice, formatArea } from '@/lib/format';
import { PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

export const revalidate = 60;

export default async function ListingDetailPage({ params }: { params: { id: string } }) {
  const supabase = createPublicClient();
  const { data: property, error: propertyError } = await supabase.from('properties').select(PROPERTY_FIELDS).eq('id', params.id).eq('verification_status', 'verified').eq('status', 'available').maybeSingle();
  if (propertyError) console.error('Failed to load property:', propertyError);
  if (!property) notFound();
  const p = property as PublicProperty;

  let agent: { id: string; name: string; response_time_avg: number | null } | null = null;
  if (p.listed_by_agent_id) {
    const { data, error: agentError } = await supabase.from('profiles').select('id, name').eq('id', p.listed_by_agent_id).maybeSingle();
    if (agentError) console.error('Failed to load agent:', agentError);
    if (data) {
      const { data: details, error: detailsError } = await supabase
        .from('agent_details')
        .select('response_time_avg')
        .eq('profile_id', p.listed_by_agent_id)
        .maybeSingle();
      if (detailsError) console.error('Failed to load agent details:', detailsError);
      agent = { ...data, response_time_avg: details?.response_time_avg ?? null };
    }
  }

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-8">
        <div className="flex gap-3">
          {p.photos[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photos[0]} alt={p.title} className="h-[340px] w-full max-w-[600px] rounded-md object-cover" />
          )}
        </div>

        <div className="mt-7 flex flex-col gap-10 md:flex-row">
          <div className="flex-[1.3]">
            <h1 className="font-serif text-3xl text-navy">{p.title}</h1>
            <div className="my-4 h-px bg-stone" />
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <Field label="Location" value={p.area} />
              <Field label="Price" value={formatPrice(p.price, p.price_max)} />
              {p.size && <Field label="Built-up" value={formatArea(p.size)} />}
              {p.bedrooms !== null && <Field label="Bedrooms" value={String(p.bedrooms)} />}
              {p.bathrooms !== null && <Field label="Bathrooms" value={String(p.bathrooms)} />}
            </div>
            {p.description && (
              <>
                <div className="mb-2 mt-5 text-xs font-medium uppercase tracking-wide text-navy/50">Description</div>
                <p className="text-sm leading-relaxed text-navy/85">{p.description}</p>
              </>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-5">
            <div className="rounded-md border border-stone p-5 shadow-sm">
              <div className="mb-3 text-sm font-medium text-navy">Request this property</div>
              <LeadForm propertyId={p.id} />
            </div>
            {agent && (
              <div className="flex items-center gap-3 border-t border-stone pt-4">
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-navy font-serif text-ivory">
                  {agent.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <div className="text-sm font-medium text-navy">{agent.name}</div>
                  <div className="text-xs text-sand">
                    {agent.response_time_avg ? `Responds ~${agent.response_time_avg}hr` : 'Housus agent'}
                  </div>
                </div>
              </div>
            )}
            <CompareToggle propertyId={p.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-navy/50">{label}</div>
      <div className="text-sm text-navy">{value}</div>
    </div>
  );
}
