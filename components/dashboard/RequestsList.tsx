'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { acceptRequest, declineRequest } from '@/lib/actions/requests';

type Request = {
  id: string;
  transactionType: string;
  area: string;
  slaDeadline: string | null;
  clientName: string | null;
  budgetRange: string | null;
  notes: string | null;
};

const LABELS: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent' };
const NOTES_LIMIT = 50;

function respondByLabel(slaDeadline: string | null): { text: string; urgent: boolean } {
  if (!slaDeadline) return { text: '', urgent: false };
  const deadline = new Date(slaDeadline);
  const minutesLeft = (deadline.getTime() - Date.now()) / 60_000;
  const text = `Respond by ${deadline.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  return { text, urgent: minutesLeft <= 15 };
}

function truncate(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

export function RequestsList({ requests }: { requests: Request[] }) {
  const [items, setItems] = useState(requests);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const router = useRouter();

  async function handleAccept(id: string) {
    setPendingId(id);
    setItems((prev) => prev.filter((r) => r.id !== id));
    const result = await acceptRequest(id);
    setPendingId(null);
    if (result.ok) router.push('/dashboard/pipeline');
    else router.refresh();
  }

  async function handleDecline(id: string) {
    setPendingId(id);
    setItems((prev) => prev.filter((r) => r.id !== id));
    await declineRequest(id);
    setPendingId(null);
  }

  if (items.length === 0) {
    return <p className="text-center text-sm text-navy/60">No incoming requests right now.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((r) => {
        const { text, urgent } = respondByLabel(r.slaDeadline);
        return (
          <div key={r.id} className="rounded-md border border-stone bg-ivory px-5 py-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-navy">
                {r.clientName ?? 'Client'} — {LABELS[r.transactionType] ?? r.transactionType} · {r.area}
              </div>
              <div className="flex items-center gap-4">
                {text && <span className={`text-sm ${urgent ? 'text-brick' : 'text-navy/60'}`}>{text}</span>}
                <Button variant="destructive" disabled={pendingId === r.id} onClick={() => handleDecline(r.id)}>Decline</Button>
                <Button disabled={pendingId === r.id} onClick={() => handleAccept(r.id)}>Accept</Button>
              </div>
            </div>
            {(r.budgetRange || r.notes) && (
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy/60">
                {r.budgetRange && <span>Budget: {r.budgetRange}</span>}
                {r.notes && <span>Notes: {truncate(r.notes, NOTES_LIMIT)}</span>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
