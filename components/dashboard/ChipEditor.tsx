'use client';
import { useState } from 'react';
import { updateAgentDetails } from '@/lib/actions/profile';

export function ChipEditor({ field, values: initialValues }: { field: 'coverage_areas' | 'specialties'; values: string[] }) {
  const [values, setValues] = useState(initialValues);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  function save(next: string[]) {
    setValues(next);
    updateAgentDetails(field, next);
  }

  function handleRemove(value: string) {
    save(values.filter((v) => v !== value));
  }

  function handleAdd() {
    const trimmed = draft.trim();
    if (trimmed && !values.includes(trimmed)) save([...values, trimmed]);
    setDraft('');
    setAdding(false);
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {values.map((value) => (
        <span key={value} className="flex items-center gap-1.5 rounded-full border border-stone bg-ivory px-3 py-1 text-sm text-navy">
          {value}
          <button onClick={() => handleRemove(value)} className="text-stone hover:text-brick" aria-label={`Remove ${value}`}>×</button>
        </span>
      ))}
      {adding ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={handleAdd}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(); } }}
          className="w-28 rounded-full border border-stone bg-ivory px-3 py-1 text-sm text-navy outline-none"
        />
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="rounded-full border border-dashed border-stone px-3 py-1 text-sm text-stone"
        >
          + Add
        </button>
      )}
    </div>
  );
}
