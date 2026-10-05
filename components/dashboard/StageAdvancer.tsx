'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { advanceStage } from '@/lib/actions/transactions';

export function StageAdvancer({ transactionId, nextStage }: { transactionId: string; nextStage: string | null }) {
  const [advancing, setAdvancing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  if (!nextStage) return null;

  async function handleAdvance() {
    setAdvancing(true);
    setError(null);
    const result = await advanceStage(transactionId, nextStage!);
    setAdvancing(false);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  return (
    <div className="flex items-center gap-3">
      {error && <span className="text-xs text-brick">{error}</span>}
      <Button onClick={handleAdvance} className={advancing ? 'opacity-60' : ''}>
        {advancing ? 'Moving…' : `Move to ${nextStage} →`}
      </Button>
    </div>
  );
}
