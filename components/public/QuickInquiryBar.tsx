'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function QuickInquiryBar() {
  const [area, setArea] = useState('');
  const router = useRouter();

  function handleSearch() {
    const params = new URLSearchParams();
    if (area) params.set('area', area);
    router.push(`/listings?${params.toString()}`);
  }

  return (
    <div className="static flex w-full flex-wrap items-center gap-2.5 border-t border-stone bg-ivory p-3.5 shadow-lg md:absolute md:left-9 md:top-[514px] md:w-fit md:rounded-md md:border">
      <input
        value={area}
        onChange={(e) => setArea(e.target.value)}
        placeholder="Area, e.g. Mont Kiara"
        className="w-full flex-1 rounded-md border border-stone px-3.5 py-1.5 text-sm text-navy placeholder:text-slate md:w-56 md:flex-none"
      />
      <button onClick={handleSearch} className="flex h-7 w-7 items-center justify-center rounded-md bg-navy text-ivory">⚲</button>
      <a href="/contact" className="whitespace-nowrap rounded-md bg-navy px-5 py-2.5 text-sm font-medium text-ivory">Inquire →</a>
    </div>
  );
}
