'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export function ListingsFilterBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [area, setArea] = useState(searchParams.get('area') ?? '');

  function search() {
    const params = new URLSearchParams(searchParams.toString());
    if (area) params.set('area', area); else params.delete('area');
    router.push(`/listings?${params.toString()}`);
  }

  return (
    <div className="mb-9 flex flex-wrap items-center gap-3">
      <div className="flex w-full items-center gap-2.5 rounded-md border border-stone py-2 pl-4 sm:w-auto sm:flex-1">
        <input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          onBlur={search}
          placeholder="Area, e.g. Mont Kiara"
          className="flex-1 text-sm text-navy placeholder:text-slate outline-none"
        />
        <button onClick={search} className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-ivory">⚲</button>
      </div>
      <span className="whitespace-nowrap rounded-md border border-stone px-4 py-2.5 text-sm text-navy">Buy ▾</span>
      <span className="rounded-md border border-stone px-4.5 py-2.5 text-sm text-navy">New Development / Subsale ▾</span>
    </div>
  );
}
