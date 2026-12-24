'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { advanceStage } from '@/lib/actions/transactions';

export function StageAdvancer({ transactionId, nextStage }: { transactionId: string; nextStage: string | null }) {
  const [advancing, setAdvancing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  if (!nextStage) {
    return (
      <span className="inline-flex rounded-full bg-emerald-900/12 px-3.5 py-1.5 micro-label text-[9px] text-emerald-900">
        Transaction Closed
      </span>
    );
  }

  async function handleAdvance() {
    setAdvancing(true);
    setError(null);
    const result = await advanceStage(transactionId, nextStage!);
    setAdvancing(false);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={advancing}
        onClick={handleAdvance}
        className="cursor-pointer rounded-lg bg-oxblood px-5 py-2.5 micro-label text-[10px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-55"
      >
        {advancing ? 'Moving…' : `Advance to ${nextStage} →`}
      </button>
      {error && <span className="text-xs text-oxblood">{error}</span>}
    </div>
  );
}
