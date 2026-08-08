'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { PublicProperty } from '@/lib/listings';
import { formatPrice, formatArea } from '@/lib/format';
import { readCompareSelection, toggleCompareSelection } from '@/lib/compare-storage';

export function CompareSimilar({ properties }: { properties: PublicProperty[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => setSelected(readCompareSelection()), []);

  if (properties.length === 0) return null;

  return (
    <section className="mt-14">
      <h2 className="mb-4 font-serif text-2xl text-navy">Compare Similar Properties</h2>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {properties.map((p) => {
          const isSelected = selected.includes(p.id);
          return (
            <div key={p.id} className="rounded-md border border-stone p-3">
              <Link href={`/listings/${p.id}`} className="block">
                {p.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photos[0]} alt={p.title} className="mb-2 h-32 w-full rounded object-cover" />
                ) : (
                  <div className="mb-2 h-32 w-full rounded bg-stone/40" />
                )}
                <div className="text-sm font-medium text-navy">{formatPrice(p.price, p.price_max)}</div>
                <div className="text-xs text-navy/60">{p.area}{p.size ? ` · ${formatArea(p.size)}` : ''}</div>
              </Link>
              <label className="mt-2 flex items-center gap-2 text-xs text-navy">
                <input type="checkbox" checked={isSelected} onChange={() => setSelected(toggleCompareSelection(p.id))} />
                Select to compare
              </label>
            </div>
          );
        })}
      </div>
      {selected.length > 1 && (
        <button
          onClick={() => router.push(`/compare?ids=${selected.join(',')}`)}
          className="mt-5 rounded-md bg-navy px-4.5 py-2 text-sm font-medium text-ivory"
        >
          Compare Selected ({selected.length}) →
        </button>
      )}
    </section>
  );
}
