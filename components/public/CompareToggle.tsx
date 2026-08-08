'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { readCompareSelection, toggleCompareSelection } from '@/lib/compare-storage';

export function CompareToggle({ propertyId }: { propertyId: string }) {
  const [selected, setSelected] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => setSelected(readCompareSelection()), []);

  const isSelected = selected.includes(propertyId);

  return (
    <div className="flex items-center justify-between">
      <button
        onClick={() => setSelected(toggleCompareSelection(propertyId))}
        className={`rounded-md border px-4 py-2 text-sm font-medium ${isSelected ? 'border-navy bg-navy text-ivory' : 'border-stone text-navy'}`}
      >
        {isSelected ? '✓ Selected to compare' : 'Add to compare'}
      </button>
      {selected.length > 1 && (
        <button
          onClick={() => router.push(`/compare?ids=${selected.join(',')}`)}
          className="rounded-md bg-navy px-4.5 py-2 text-sm font-medium text-ivory"
        >
          Compare Selected ({selected.length}) →
        </button>
      )}
    </div>
  );
}
