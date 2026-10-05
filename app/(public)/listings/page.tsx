import { SiteHeader } from '@/components/public/SiteHeader';
import { PropertyCard } from '@/components/public/PropertyCard';
import { ListingsFilterBar } from '@/components/public/ListingsFilterBar';
import { LeadForm } from '@/components/public/LeadForm';
import { createPublicClient } from '@/lib/supabase/public';
import { parseListingFilters, PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

export const revalidate = 60;

export default async function ListingsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const filters = parseListingFilters(new URLSearchParams(searchParams));
  const supabase = createPublicClient();
  let query = supabase.from('properties').select(PROPERTY_FIELDS).eq('verification_status', 'verified').eq('status', 'available');
  if (filters.area) query = query.ilike('area', `%${filters.area}%`);
  if (filters.category) query = query.eq('listing_category', filters.category);
  if (filters.minPrice) query = query.gte('price', filters.minPrice);
  if (filters.maxPrice) query = query.lte('price', filters.maxPrice);
  if (filters.minBeds) query = query.gte('bedrooms', filters.minBeds);
  const { data: listings, error } = await query;
  if (error) console.error('Failed to load listings:', error);

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-9">
        <h1 className="font-serif text-3xl text-navy">All Listings</h1>
        <div className="my-3 h-px bg-sand" />
        <ListingsFilterBar />
        {filters.area && (
          <div className="mb-6 flex items-center gap-2.5">
            <span className="flex items-center gap-2 rounded-full bg-navy py-1.5 pl-3 pr-2.5 text-xs font-medium text-ivory">
              {filters.area} <span className="opacity-70">×</span>
            </span>
            <span className="text-sm text-navy/55">{(listings ?? []).length} result{(listings ?? []).length === 1 ? '' : 's'}</span>
          </div>
        )}
        {(listings ?? []).length === 0 ? (
          <p className="py-12 text-center text-sm text-navy/40">No listings match your search right now.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(listings as PublicProperty[]).map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        )}
      </div>
      <div className="px-12 py-14">
        <div className="flex flex-col items-start gap-6 rounded-lg bg-cream p-10 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
          <div className="max-w-sm">
            <h2 className="font-serif text-2xl text-navy">Can&apos;t find what you&apos;re looking for?</h2>
            <p className="mt-2 text-sm text-navy/65">Let us know and we&apos;ll find it for you.</p>
          </div>
          <div className="w-full max-w-lg flex-1">
            <LeadForm submitLabel="Notify me →" showMessage={false} showPreferences />
          </div>
        </div>
      </div>
    </div>
  );
}
