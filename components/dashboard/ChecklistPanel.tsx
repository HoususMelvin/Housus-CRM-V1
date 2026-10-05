'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/Input';
import { addChecklistItem, updateDocumentStatus } from '@/lib/actions/transaction-workspace';

type Document = { id: string; name: string; status: string };

export function ChecklistPanel({ transactionId, documents }: { transactionId: string; documents: Document[] }) {
  const [name, setName] = useState('');
  const router = useRouter();

  async function toggle(doc: Document) {
    await updateDocumentStatus(doc.id, transactionId, doc.status === 'verified' ? 'pending' : 'verified');
    router.refresh();
  }

  async function handleAdd() {
    if (!name.trim()) return;
    await addChecklistItem(transactionId, name);
    setName('');
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-col gap-3">
        {documents.length === 0 && <p className="text-sm text-stone">No checklist items yet.</p>}
        {documents.map((doc) => (
          <button
            key={doc.id}
            onClick={() => toggle(doc)}
            className="flex items-center gap-2.5 text-left text-sm text-navy"
          >
            <span className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-[3px] text-[11px] ${doc.status === 'verified' ? 'bg-sage text-ivory' : 'border-[1.5px] border-stone'}`}>
              {doc.status === 'verified' ? '✓' : ''}
            </span>
            <span className={doc.status === 'rejected' ? 'text-brick' : ''}>{doc.name}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add checklist item…" className="flex-1" />
        <button onClick={handleAdd} className="rounded-md border border-stone px-4 text-sm text-navy">Add</button>
      </div>
    </div>
  );
}
