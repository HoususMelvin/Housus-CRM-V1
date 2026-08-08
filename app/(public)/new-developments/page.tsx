import { SiteHeader } from '@/components/public/SiteHeader';
import { PropertyCard } from '@/components/public/PropertyCard';
import { createPublicClient } from '@/lib/supabase/public';
import { PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

export const revalidate = 60;

export default async function NewDevelopmentsPage() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('properties')
    .select(PROPERTY_FIELDS)
    .eq('verification_status', 'verified')
    .eq('status', 'available')
    .eq('listing_category', 'new_development')
    .order('is_featured', { ascending: false });
  if (error) console.error('Failed to load new developments:', error);
  const listings = (data ?? []) as PublicProperty[];

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-9">
        <h1 className="font-serif text-3xl text-navy">New Developments</h1>
        <div className="my-3 h-px bg-sand" />
        {listings.length === 0 ? (
          <p className="py-12 text-center text-sm text-navy/40">No new developments listed right now.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
