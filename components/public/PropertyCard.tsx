import Link from 'next/link';
import type { PublicProperty } from '@/lib/listings';
import { formatPrice, formatArea } from '@/lib/format';

export function PropertyCard({ property }: { property: PublicProperty }) {
  const badge = property.listing_category === 'new_development' ? 'NEW DEV' : null;
  return (
    <Link href={`/listings/${property.id}`} className="group relative block aspect-square overflow-hidden rounded-md border border-stone">
      {property.photos[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={property.photos[0]} alt={property.title} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-stone/40" />
      )}
      {badge && (
        <span className="absolute left-3 top-3 rounded bg-sand px-2 py-1 text-[10px] font-semibold tracking-wide text-navy">{badge}</span>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/90 to-transparent p-4 pt-9">
        <div className="font-medium text-ivory">{formatPrice(property.price, property.price_max)}</div>
        <div className="text-xs text-ivory/80">{property.area}{property.size ? ` · ${formatArea(property.size)}` : ''}</div>
      </div>
    </Link>
  );
}
