'use client';
import { useState } from 'react';
import { submitLead } from '@/lib/actions/leads';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function LeadForm({
  propertyId = '',
  submitLabel = 'Send inquiry →',
  showMessage = true,
}: {
  propertyId?: string;
  submitLabel?: string;
  showMessage?: boolean;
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
      <Input name="email" type="email" placeholder="Email" required />
      <Input name="phone" placeholder="Phone" />
      {showMessage && (
        <textarea name="message" placeholder="Message" className="rounded-md border border-stone bg-ivory px-3.5 py-2.5 text-sm text-navy placeholder:text-slate" />
      )}
      {error && <p className="text-sm text-brick">{error}</p>}
      <Button type="submit" disabled={status === 'submitting'}>{submitLabel}</Button>
    </form>
  );
}
