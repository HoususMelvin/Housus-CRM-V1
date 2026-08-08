import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';
import { CompareToggle } from '@/components/public/CompareToggle';
import { PhotoGallery } from '@/components/public/PhotoGallery';
import { CompareSimilar } from '@/components/public/CompareSimilar';
import { createPublicClient } from '@/lib/supabase/public';
import { formatPrice, formatArea } from '@/lib/format';
import { PROPERTY_FIELDS, getListingBadge, type PublicProperty, type UnitType } from '@/lib/listings';

export const revalidate = 60;

type AgentSummary = { id: string; name: string; response_time_avg: number | null };

export default async function ListingDetailPage({ params }: { params: { id: string } }) {
  const supabase = createPublicClient();
  const { data: property, error: propertyError } = await supabase.from('properties').select(PROPERTY_FIELDS).eq('id', params.id).eq('verification_status', 'verified').eq('status', 'available').maybeSingle();
  if (propertyError) console.error('Failed to load property:', propertyError);
  if (!property) notFound();
  const p = property as PublicProperty;
  const badge = getListingBadge(p);

  const agents: AgentSummary[] = [];
  if (p.listed_by_agent_id) {
    const { data: primary, error: primaryError } = await supabase.from('profiles').select('id, name').eq('id', p.listed_by_agent_id).maybeSingle();
    if (primaryError) console.error('Failed to load agent:', primaryError);
    if (primary) {
      const { data: primaryDetails, error: primaryDetailsError } = await supabase
        .from('agent_details')
        .select('response_time_avg, coverage_areas')
        .eq('profile_id', p.listed_by_agent_id)
        .maybeSingle();
      if (primaryDetailsError) console.error('Failed to load agent details:', primaryDetailsError);
      agents.push({ id: primary.id, name: primary.name, response_time_avg: primaryDetails?.response_time_avg ?? null });

      const firstArea = primaryDetails?.coverage_areas?.[0];
      if (firstArea) {
        const { data: similar, error: similarError } = await supabase
          .from('agent_details')
          .select('response_time_avg, profiles!agent_details_profile_id_fkey(id, name)')
          .contains('coverage_areas', [firstArea])
          .neq('profile_id', p.listed_by_agent_id)
          .limit(1);
        if (similarError) console.error('Failed to load similar agent:', similarError);
        const other = (similar ?? [])[0] as unknown as { response_time_avg: number | null; profiles: { id: string; name: string } | null } | undefined;
        if (other?.profiles) {
          agents.push({ id: other.profiles.id, name: other.profiles.name, response_time_avg: other.response_time_avg ?? null });
        }
      }
    }
  }

  const { data: similarData, error: similarPropsError } = await supabase
    .from('properties')
    .select(PROPERTY_FIELDS)
    .eq('verification_status', 'verified')
    .eq('status', 'available')
    .eq('area', p.area)
    .neq('id', p.id)
    .limit(3);
  if (similarPropsError) console.error('Failed to load similar properties:', similarPropsError);
  const similarProperties = (similarData ?? []) as PublicProperty[];

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-8">
        <span className={`mb-3 inline-block rounded px-2 py-1 text-[10px] font-semibold tracking-wide ${badge.variant === 'sand' ? 'bg-sand text-navy' : 'border border-navy text-navy'}`}>
          {badge.text}
        </span>
        <PhotoGallery photos={p.photos} alt={p.title} />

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
              {p.tenure && <Field label="Tenure" value={p.tenure} />}
              {p.developer && <Field label="Developer" value={p.developer} />}
              {p.maintenance_fee !== null && <Field label="Maintenance Fee" value={`RM ${p.maintenance_fee.toFixed(2)} psf/mo`} />}
            </div>
            {p.description && (
              <>
                <div className="mb-2 mt-5 text-xs font-medium uppercase tracking-wide text-navy/50">Description</div>
                <p className="text-sm leading-relaxed text-navy/85">{p.description}</p>
              </>
            )}
            {p.unit_types && p.unit_types.length > 0 && <UnitTypesTable unitTypes={p.unit_types} />}
            {p.amenities.length > 0 && <AmenitiesList amenities={p.amenities} />}
          </div>
          <div className="flex flex-1 flex-col gap-5">
            <div className="rounded-md border border-stone p-5 shadow-sm">
              <div className="mb-3 text-sm font-medium text-navy">Request this property</div>
              <LeadForm propertyId={p.id} showPreferences />
            </div>
            {agents.length > 0 && (
              <div className="border-t border-stone pt-4">
                <div className="mb-3 text-xs font-medium uppercase tracking-wide text-navy/50">Recommended Agents</div>
                <div className="flex flex-col gap-3">
                  {agents.map((agent) => (
                    <div key={agent.id} className="flex items-center gap-3">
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
                  ))}
                </div>
              </div>
            )}
            <CompareToggle propertyId={p.id} />
          </div>
        </div>

        <CompareSimilar properties={similarProperties} />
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

function UnitTypesTable({ unitTypes }: { unitTypes: UnitType[] }) {
  return (
    <div className="mt-6">
      <div className="mb-2 text-xs font-medium uppercase tracking-wide text-navy/50">Unit Types</div>
      <table className="w-full text-left text-sm text-navy">
        <thead>
          <tr className="border-b border-stone text-xs uppercase tracking-wide text-navy/50">
            <th className="py-2 font-medium">Type</th>
            <th className="py-2 font-medium">Size</th>
            <th className="py-2 font-medium">Price</th>
          </tr>
        </thead>
        <tbody>
          {unitTypes.map((u) => (
            <tr key={u.type} className="border-b border-stone/60">
              <td className="py-2">{u.type}</td>
              <td className="py-2">{formatArea(u.size)}</td>
              <td className="py-2">{formatPrice(u.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AmenitiesList({ amenities }: { amenities: string[] }) {
  return (
    <div className="mt-6">
      <div className="mb-2 text-xs font-medium uppercase tracking-wide text-navy/50">Amenities</div>
      <div className="flex flex-wrap gap-2">
        {amenities.map((a) => (
          <span key={a} className="rounded-full border border-stone px-3 py-1 text-xs text-navy">{a}</span>
        ))}
      </div>
    </div>
  );
}
