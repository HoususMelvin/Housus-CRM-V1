import Link from 'next/link';
import { SiteHeader } from '@/components/public/SiteHeader';
import { createPublicClient } from '@/lib/supabase/public';
import { formatPrice, formatArea } from '@/lib/format';
import { PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

const ROWS: { label: string; render: (p: PublicProperty) => string }[] = [
  { label: 'Price', render: (p) => formatPrice(p.price, p.price_max) },
  { label: 'Location', render: (p) => p.area },
  { label: 'Built-up', render: (p) => (p.size ? formatArea(p.size) : '—') },
  { label: 'Bedrooms', render: (p) => (p.bedrooms !== null ? String(p.bedrooms) : '—') },
  { label: 'Category', render: (p) => (p.listing_category === 'new_development' ? 'New Development' : 'Resale') },
];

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
        <Link href="/listings" className="text-sm text-navy/60 underline">← Back to listings</Link>
        <h1 className="mt-1.5 font-serif text-3xl text-navy">Compare Properties</h1>
        <div className="my-3 h-px bg-sand" />
        {properties.length === 0 ? (
          <p className="py-12 text-center text-sm text-navy/40">Select properties from a listing page to compare them here.</p>
        ) : (
          <div className="overflow-x-auto">
            <div
              className="grid"
              style={{
                gridTemplateColumns: `140px repeat(${properties.length}, minmax(160px, 1fr))`,
                minWidth: `${140 + properties.length * 160}px`,
              }}
            >
              <div />
              {properties.map((p) => (
                <div key={p.id} className="mt-3.5 font-serif text-lg text-navy">{p.title}</div>
              ))}
              {ROWS.map((row) => (
                <RowCells key={row.label} row={row} properties={properties} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function RowCells({ row, properties }: { row: { label: string; render: (p: PublicProperty) => string }; properties: PublicProperty[] }) {
  return (
    <>
      <div className="self-center border-t border-stone py-3.5 text-xs font-medium uppercase tracking-wide text-navy/50">{row.label}</div>
      {properties.map((p) => (
        <div key={p.id} className="border-t border-stone py-3.5 text-sm text-navy/80">{row.render(p)}</div>
      ))}
    </>
  );
}
