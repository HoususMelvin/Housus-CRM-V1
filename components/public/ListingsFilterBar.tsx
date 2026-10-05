'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

const PRICE_BANDS = [
  { label: 'Any Price', min: undefined, max: undefined },
  { label: 'Under RM 1 mil', min: undefined, max: 1_000_000 },
  { label: 'RM 1–3 mil', min: 1_000_000, max: 3_000_000 },
  { label: 'RM 3 mil+', min: 3_000_000, max: undefined },
];

const BED_BANDS = [
  { label: '0+ Beds', min: undefined },
  { label: '2+ Beds', min: 2 },
  { label: '3+ Beds', min: 3 },
  { label: '4+ Beds', min: 4 },
];

export function ListingsFilterBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [area, setArea] = useState(searchParams.get('area') ?? '');

  function updateParams(next: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value); else params.delete(key);
    }
    router.push(`/listings?${params.toString()}`);
  }

  function search() {
    updateParams({ area: area || undefined });
  }

  const currentMinPrice = searchParams.get('minPrice');
  const currentMaxPrice = searchParams.get('maxPrice');
  const priceIndex = PRICE_BANDS.findIndex(
    (b) => (b.min?.toString() ?? '') === (currentMinPrice ?? '') && (b.max?.toString() ?? '') === (currentMaxPrice ?? '')
  );

  const currentMinBeds = searchParams.get('minBeds');
  const bedsIndex = BED_BANDS.findIndex((b) => (b.min?.toString() ?? '') === (currentMinBeds ?? ''));

  return (
    <div className="mb-9 flex flex-wrap items-center gap-3">
      <div className="flex w-full items-center gap-2.5 rounded-md border border-stone bg-ivory py-2 pl-4 sm:w-auto sm:flex-1">
        <input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          onBlur={search}
          placeholder="Area, e.g. Mont Kiara"
          className="flex-1 bg-transparent text-sm text-navy placeholder:text-slate outline-none"
        />
        <button onClick={search} className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-ivory">⚲</button>
      </div>
      <select
        defaultValue={searchParams.get('category') ?? ''}
        onChange={(e) => updateParams({ category: e.target.value || undefined })}
        className="rounded-md border border-stone bg-ivory px-4 py-2.5 text-sm text-navy"
      >
        <option value="">New Development / Subsale ▾</option>
        <option value="resale">Resale</option>
        <option value="new_development">New Development</option>
      </select>
      <select
        defaultValue={priceIndex >= 0 ? priceIndex : 0}
        onChange={(e) => {
          const band = PRICE_BANDS[Number(e.target.value)];
          updateParams({ minPrice: band?.min?.toString(), maxPrice: band?.max?.toString() });
        }}
        className="rounded-md border border-stone bg-ivory px-4 py-2.5 text-sm text-navy"
      >
        {PRICE_BANDS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}
      </select>
      <select
        defaultValue={bedsIndex >= 0 ? bedsIndex : 0}
        onChange={(e) => {
          const band = BED_BANDS[Number(e.target.value)];
          updateParams({ minBeds: band?.min?.toString() });
        }}
        className="rounded-md border border-stone bg-ivory px-4 py-2.5 text-sm text-navy"
      >
        {BED_BANDS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}
      </select>
    </div>
  );
}
