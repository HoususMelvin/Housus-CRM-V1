'use client';
import { useState } from 'react';
import type { InsightItem } from '@/lib/market-insights';
import { formatRelativeTime } from '@/lib/format';

const RANGES: { label: string; hours: number }[] = [
  { label: 'Last 24 hrs', hours: 24 },
  { label: 'Last 48 hrs', hours: 48 },
  { label: 'Last 7 days', hours: 24 * 7 },
  { label: 'All time', hours: Infinity },
];

export function InsightsFeed({ items }: { items: InsightItem[] }) {
  const [rangeHours, setRangeHours] = useState(Infinity);
  const now = Date.now();
  const filtered = items.filter((item) => {
    if (rangeHours === Infinity) return true;
    const ageHours = (now - new Date(item.publishedAt).getTime()) / 3_600_000;
    return ageHours <= rangeHours;
  });

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <span className="text-xs text-navy/50">Show:</span>
        {RANGES.map((r) => (
          <button
            key={r.label}
            onClick={() => setRangeHours(r.hours)}
            className={`rounded-full px-3.5 py-2 text-xs font-medium ${rangeHours === r.hours ? 'bg-navy text-ivory' : 'border border-stone text-navy'}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <div className="flex flex-col">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-navy/40">No stories in this range.</p>
        ) : (
          filtered.map((a) => (
            <div key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-stone py-4">
              <div className="flex items-center gap-2.5">
                {a.featured && (
                  <span className="rounded bg-sand px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-navy">Featured</span>
                )}
                <div className="font-serif text-base text-navy">{a.title}</div>
              </div>
              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener" className="whitespace-nowrap text-xs text-navy/50">{a.source} · {formatRelativeTime(a.publishedAt)}</a>
              ) : (
                <span className="whitespace-nowrap text-xs text-navy/50">{a.source} · {formatRelativeTime(a.publishedAt)}</span>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
