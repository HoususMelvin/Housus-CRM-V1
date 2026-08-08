'use client';
import { useState } from 'react';
import { submitLead } from '@/lib/actions/leads';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const LOCATIONS = ['Bangsar', 'Mont Kiara', 'Bukit Bintang', 'TRX', 'KLCC', 'Damansara Heights', 'Taman Desa'];

export function LeadForm({
  propertyId = '',
  submitLabel = 'Send inquiry →',
  showMessage = true,
  showPreferences = false,
}: {
  propertyId?: string;
  submitLabel?: string;
  showMessage?: boolean;
  showPreferences?: boolean;
}) {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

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
      <div className="rounded-md border border-stone p-6 text-center">
        <div className="font-serif text-xl text-navy">Thanks — we&apos;ll be in touch</div>
        <p className="mt-2 text-sm text-navy/70">An agent will reach out within 2 hours.</p>
      </div>
    );
  }

  return (
    <form action={handleSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="propertyId" value={propertyId} />
      <Input name="name" placeholder="Name" required />
      <Input name="email" type="email" placeholder="Email" />
      <Input name="phone" placeholder="Phone" />
      {showPreferences && (
        <>
          <select name="preferredLocation" defaultValue="" className="rounded-md border border-stone bg-ivory px-3.5 py-2.5 text-sm text-navy">
            <option value="">Preferred Location ▾</option>
            {LOCATIONS.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
          </select>
          <Input name="budgetRange" placeholder="Budget Range" />
          <Input name="squareFt" placeholder="Square Ft" />
        </>
      )}
      {showMessage && (
        <textarea name="message" placeholder="Message" className="rounded-md border border-stone bg-ivory px-3.5 py-2.5 text-sm text-navy placeholder:text-slate" />
      )}
      {error && <p className="text-sm text-brick">{error}</p>}
      <Button type="submit" disabled={status === 'submitting'}>{submitLabel}</Button>
    </form>
  );
}
