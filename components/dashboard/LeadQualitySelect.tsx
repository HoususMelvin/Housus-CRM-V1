'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { StyledSelect } from '@/components/ui/StyledSelect';
import { updateLeadQuality } from '@/lib/actions/transactions';

export function LeadQualitySelect({ transactionId, quality }: { transactionId: string; quality: string | null }) {
  const [value, setValue] = useState(quality ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  async function handleChange(next: string) {
    setValue(next);
    setSaving(true);
    setSaved(false);
    const result = await updateLeadQuality(transactionId, next);
    setSaving(false);
    if (result.ok) {
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2200);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="micro-label text-[9px] text-onyx/60">Lead Qualification</span>
      <StyledSelect
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        disabled={saving}
        className="py-2"
      >
        <option value="" disabled>
          Select quality…
        </option>
        <option value="good">Good Fit (Qualified)</option>
        <option value="unsure">Unsure (Nurturing)</option>
        <option value="bad">Unqualified / Low Intent</option>
      </StyledSelect>
      {saved && (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
          <Check className="h-3.5 w-3.5" />
          Updated
        </span>
      )}
    </div>
  );
}
