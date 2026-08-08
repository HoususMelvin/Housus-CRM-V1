'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getListingBadge, type PublicProperty } from '@/lib/listings';
import { formatPrice, formatArea, formatPricePerSqft } from '@/lib/format';
import { removeFromCompareSelection } from '@/lib/compare-storage';

const ROWS: { label: string; render: (p: PublicProperty) => string }[] = [
  { label: 'Price', render: (p) => formatPrice(p.price, p.price_max) },
  { label: 'Location', render: (p) => p.area },
  { label: 'Built-up', render: (p) => (p.size ? formatArea(p.size) : '—') },
  { label: 'Price/sqft', render: (p) => formatPricePerSqft(p.price, p.size) },
  { label: 'Layout', render: (p) => (p.bedrooms !== null && p.bathrooms !== null ? `${p.bedrooms} bed · ${p.bathrooms} bath` : '—') },
  { label: 'Tenure', render: (p) => p.tenure ?? '—' },
  { label: 'Maintenance', render: (p) => (p.maintenance_fee !== null ? `RM ${p.maintenance_fee.toFixed(2)} psf/mo` : '—') },
  { label: 'Nearest Transit', render: (p) => p.nearest_transit ?? '—' },
  { label: 'Rental Yield', render: (p) => (p.rental_yield !== null ? `${p.rental_yield.toFixed(1)}%` : '—') },
  { label: 'Status', render: (p) => (p.listing_category === 'new_development' ? (p.completion_stage ?? '—') : (p.status === 'available' ? 'Available' : p.status)) },
  { label: 'Highlight', render: (p) => p.highlight ?? '—' },
];

export function CompareTable({ properties }: { properties: PublicProperty[] }) {
  const router = useRouter();

  function handleRemove(id: string) {
    removeFromCompareSelection(id);
    const remaining = properties.filter((p) => p.id !== id).map((p) => p.id);
    router.push(remaining.length ? `/compare?ids=${remaining.join(',')}` : '/listings');
  }

  return (
    <div className="overflow-x-auto">
      <div
        className="grid"
        style={{
          gridTemplateColumns: `140px repeat(${properties.length}, minmax(160px, 1fr))`,
          minWidth: `${140 + properties.length * 160}px`,
        }}
      >
        <div />
        {properties.map((p) => {
          const badge = getListingBadge(p);
          return (
            <div key={p.id} className="mt-3.5">
              {p.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photos[0]} alt={p.title} className="mb-2 h-24 w-full rounded object-cover" />
              ) : (
                <div className="mb-2 h-24 w-full rounded bg-stone/40" />
              )}
              <span className={`mb-1 inline-block rounded px-2 py-0.5 text-[9px] font-semibold tracking-wide ${badge.variant === 'sand' ? 'bg-sand text-navy' : 'border border-navy text-navy'}`}>
                {badge.text}
              </span>
              <div className="font-serif text-lg text-navy">{p.title}</div>
            </div>
          );
        })}
        {ROWS.map((row) => (
          <RowCells key={row.label} row={row} properties={properties} />
        ))}
        <div />
        {properties.map((p) => (
          <div key={p.id} className="flex gap-2 border-t border-stone py-3.5">
            <Link href={`/listings/${p.id}`} className="rounded-md border border-navy px-3 py-1.5 text-xs font-medium text-navy">View listing</Link>
            <button onClick={() => handleRemove(p.id)} className="rounded-md border border-brick px-3 py-1.5 text-xs font-medium text-brick">Remove</button>
          </div>
        ))}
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
