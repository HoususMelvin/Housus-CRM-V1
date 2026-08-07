'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const STORAGE_KEY = 'housus-compare';

function readSelected(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function CompareToggle({ propertyId }: { propertyId: string }) {
  const [selected, setSelected] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => setSelected(readSelected()), []);

  function toggle() {
    const current = readSelected();
    const next = current.includes(propertyId)
      ? current.filter((id) => id !== propertyId)
      : [...current, propertyId].slice(-3);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSelected(next);
  }

  const isSelected = selected.includes(propertyId);

  return (
    <div className="flex items-center justify-between">
      <button
        onClick={toggle}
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
