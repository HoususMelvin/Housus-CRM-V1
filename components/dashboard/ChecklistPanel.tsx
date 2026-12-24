'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Check, Plus, Trash2 } from 'lucide-react';
import {
  addChecklistItem,
  deleteChecklistItem,
  updateDocumentStatus,
} from '@/lib/actions/transaction-workspace';

type Document = { id: string; name: string; status: string };

const STATUS_BADGE: Record<string, string> = {
  verified: 'bg-emerald-900/12 text-emerald-900',
  rejected: 'bg-oxblood/15 text-oxblood',
  pending: 'bg-bone text-onyx/70 hairline-border',
};

export function ChecklistPanel({ transactionId, documents }: { transactionId: string; documents: Document[] }) {
  const [name, setName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const router = useRouter();

  async function setStatus(doc: Document, next: 'pending' | 'verified' | 'rejected') {
    setBusyId(doc.id);
    setFeedback(null);
    const res = await updateDocumentStatus(doc.id, transactionId, next);
    setBusyId(null);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    router.refresh();
  }

  async function handleRemove(doc: Document) {
    setBusyId(doc.id);
    setFeedback(null);
    const res = await deleteChecklistItem(doc.id, transactionId);
    setBusyId(null);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    router.refresh();
  }

  async function handleAdd(e?: React.FormEvent) {
    e?.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    setFeedback(null);
    const res = await addChecklistItem(transactionId, name);
    setAdding(false);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    setName('');
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {documents.length === 0 ? (
        <p className="rounded-lg bg-bone/55 p-4 text-xs text-onyx/60 hairline-border">
          No checklist items yet. Add SPA, booking form, or loan documents below.
        </p>
      ) : (
        <div className="divide-y divide-line rounded-xl bg-bone/45 hairline-border">
          {documents.map((doc) => {
            const isVerified = doc.status === 'verified';
            const isRejected = doc.status === 'rejected';
            return (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <button
                  type="button"
                  disabled={busyId === doc.id}
                  onClick={() => setStatus(doc, isVerified ? 'pending' : 'verified')}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                      isVerified
                        ? 'border-emerald-800 bg-emerald-800 text-[#E8DED2]'
                        : isRejected
                          ? 'border-oxblood bg-oxblood/15 text-oxblood'
                          : 'border-onyx/35 bg-alabaster hover:border-oxblood'
                    }`}
                  >
                    {isVerified && <Check className="h-3.5 w-3.5" />}
                    {isRejected && <AlertTriangle className="h-3 w-3" />}
                  </span>
                  <span
                    className={`truncate font-medium ${
                      isVerified ? 'text-onyx/55 line-through' : isRejected ? 'text-oxblood' : 'text-onyx'
                    }`}
                  >
                    {doc.name}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 micro-label text-[8px] ${STATUS_BADGE[doc.status] ?? STATUS_BADGE.pending}`}>
                    {doc.status}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => setStatus(doc, isRejected ? 'pending' : 'rejected')}
                    title={isRejected ? 'Clear issue flag' : 'Flag document issue'}
                    className="cursor-pointer rounded-md px-2 py-1 text-[11px] text-onyx/60 transition hover:bg-bone hover:text-oxblood"
                  >
                    {isRejected ? 'Clear Flag' : 'Flag'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => handleRemove(doc)}
                    aria-label={`Remove ${doc.name}`}
                    className="cursor-pointer rounded-md p-1.5 text-onyx/50 transition hover:bg-bone hover:text-oxblood"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {feedback && <p className="text-xs text-oxblood">{feedback}</p>}

      <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add checklist item (e.g. Signed Booking Form, Loan Offer Letter)…"
          className="h-10 min-w-[200px] flex-1 rounded-lg bg-bone/60 px-3.5 text-xs text-onyx hairline-border placeholder:text-onyx/45 focus:border-oxblood focus:outline-none"
        />
        <button
          type="submit"
          disabled={adding || !name.trim()}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-oxblood px-4 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          {adding ? 'Adding…' : 'Add Item'}
        </button>
      </form>
    </div>
  );
}
