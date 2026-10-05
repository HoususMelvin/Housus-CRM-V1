'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Select } from '@/components/ui/Select';
import { updateLeadQuality } from '@/lib/actions/transactions';

export function LeadQualitySelect({ transactionId, quality }: { transactionId: string; quality: string | null }) {
  const [value, setValue] = useState(quality ?? '');
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function handleChange(next: string) {
    setValue(next);
    setSaving(true);
    const result = await updateLeadQuality(transactionId, next);
    setSaving(false);
    if (result.ok) router.refresh();
  }

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-navy/50">Lead Quality</p>
      <Select
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        disabled={saving}
        className={`mt-1 ${saving ? 'opacity-60' : ''}`}
      >
        <option value="" disabled>Select…</option>
        <option value="good">Good</option>
        <option value="bad">Bad</option>
        <option value="unsure">Unsure</option>
      </Select>
    </div>
  );
}
