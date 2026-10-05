import Link from 'next/link';
import { SiteHeader } from '@/components/public/SiteHeader';
import { CompareTable } from '@/components/public/CompareTable';
import { createPublicClient } from '@/lib/supabase/public';
import { PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

export default async function ComparePage({ searchParams }: { searchParams: { ids?: string } }) {
  const ids = (searchParams.ids ?? '').split(',').filter(Boolean);
  const supabase = createPublicClient();
  const { data, error } = ids.length
    ? await supabase.from('properties').select(PROPERTY_FIELDS).in('id', ids)
    : { data: [], error: null };
  if (error) console.error('Failed to load properties for comparison:', error);
  const properties = (data ?? []) as PublicProperty[];

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 py-8">
        <div className="flex items-baseline justify-between">
          <div>
            <Link href="/listings" className="text-sm text-navy/60 underline">← Back to listings</Link>
            <h1 className="mt-1.5 font-serif text-3xl text-navy">Compare Properties</h1>
          </div>
          {properties.length > 0 && (
            <span className="text-sm text-navy/60">{properties.length} propert{properties.length === 1 ? 'y' : 'ies'} selected</span>
          )}
        </div>
        <div className="my-3 h-px bg-sand" />
        {properties.length === 0 ? (
          <p className="py-12 text-center text-sm text-navy/40">Select properties from a listing page to compare them here.</p>
        ) : (
          <CompareTable properties={properties} />
        )}
      </div>
    </div>
  );
}
