'use client';
import { useRouter, useSearchParams } from 'next/navigation';

export function ListingsFilterBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const area = searchParams.get('area') ?? '';

  function updateArea(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set('area', value); else params.delete('area');
    router.push(`/listings?${params.toString()}`);
  }

  return (
    <div className="mb-9 flex items-center gap-3">
      <div className="flex flex-1 items-center gap-2.5 rounded-md border border-stone py-2 pl-4">
        <input
          defaultValue={area}
          onBlur={(e) => updateArea(e.target.value)}
          placeholder="Area, e.g. Mont Kiara"
          className="flex-1 text-sm text-navy placeholder:text-slate outline-none"
        />
        <button onClick={() => updateArea('')} className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-ivory">⚲</button>
      </div>
      <span className="whitespace-nowrap rounded-md border border-stone px-4 py-2.5 text-sm text-navy">Buy ▾</span>
      <span className="whitespace-nowrap rounded-md border border-stone px-4.5 py-2.5 text-sm text-navy">New Development / Subsale ▾</span>
    </div>
  );
}
