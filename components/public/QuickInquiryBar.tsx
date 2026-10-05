'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitLead } from '@/lib/actions/leads';

export function QuickInquiryBar() {
  const [area, setArea] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const router = useRouter();

  function handleAreaSearch() {
    const params = new URLSearchParams();
    if (area) params.set('area', area);
    router.push(`/listings?${params.toString()}`);
  }

  async function handleSubmit(formData: FormData) {
    setStatus('submitting');
    const result = await submitLead(formData);
    if (result.ok) {
      setStatus('done');
    } else {
      setError(result.error);
      setStatus('error');
    }
  }

  if (status === 'done') {
    return (
      <div className="static flex w-full items-center justify-center border-t border-stone bg-ivory p-3.5 text-center shadow-lg md:absolute md:left-9 md:top-[514px] md:w-fit md:rounded-md md:border">
        <p className="text-sm text-navy">Thanks — we&apos;ll be in touch shortly.</p>
      </div>
    );
  }

  return (
    <form action={handleSubmit} className="static flex w-full flex-wrap items-center gap-2.5 border-t border-stone bg-ivory p-3.5 shadow-lg md:absolute md:left-9 md:top-[514px] md:w-fit md:rounded-md md:border">
      <div className="flex w-full items-center gap-2 rounded-md border border-stone bg-ivory px-3.5 py-1.5 md:w-56">
        <input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAreaSearch();
            }
          }}
          placeholder="Area, e.g. Mont Kiara"
          className="flex-1 bg-transparent text-sm text-navy placeholder:text-slate outline-none"
        />
        <button type="button" onClick={handleAreaSearch} className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded bg-navy text-ivory">⚲</button>
      </div>
      <select name="transactionType" defaultValue="buy" className="rounded-md border border-stone bg-ivory px-3.5 py-1.5 text-sm text-navy">
        <option value="buy">Buy ▾</option>
        <option value="rent">Rent ▾</option>
        <option value="sell">Sell ▾</option>
      </select>
      <input name="name" placeholder="Name" required className="w-full flex-1 rounded-md border border-stone bg-ivory px-3.5 py-1.5 text-sm text-navy placeholder:text-slate md:w-32 md:flex-none" />
      <input name="phone" placeholder="Phone" className="w-full flex-1 rounded-md border border-stone bg-ivory px-3.5 py-1.5 text-sm text-navy placeholder:text-slate md:w-32 md:flex-none" />
      {error && <p className="w-full text-xs text-brick">{error}</p>}
      <button type="submit" disabled={status === 'submitting'} className="whitespace-nowrap rounded-md bg-navy px-5 py-2.5 text-sm font-medium text-ivory">Inquire →</button>
    </form>
  );
}
