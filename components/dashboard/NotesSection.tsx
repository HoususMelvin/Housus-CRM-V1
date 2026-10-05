'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { addNote } from '@/lib/actions/transactions';

type Note = { id: string; body: string; createdAt: string; authorName: string | null };

export function NotesSection({ transactionId, notes: initialNotes }: { transactionId: string; notes: Note[] }) {
  const [notes, setNotes] = useState(initialNotes);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleAdd() {
    const body = draft.trim();
    if (!body) return;
    setSubmitting(true);
    const result = await addNote(transactionId, body);
    setSubmitting(false);
    if (result.ok) {
      setNotes((prev) => [{ id: crypto.randomUUID(), body, createdAt: new Date().toISOString(), authorName: null }, ...prev]);
      setDraft('');
    }
  }

  return (
    <div className="mt-3">
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Add a note…"
        rows={3}
        className="w-full rounded-md border border-stone bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate"
      />
      <div className="mt-2 flex justify-end">
        <Button onClick={handleAdd} disabled={submitting || !draft.trim()}>Add note</Button>
      </div>
      <div className="mt-4 flex flex-col">
        {notes.map((note) => (
          <div key={note.id} className="border-b border-stone py-3 text-sm text-navy">
            <p>{note.body}</p>
            <p className="mt-1 text-xs text-stone">
              {note.authorName ? `${note.authorName} · ` : ''}
              {new Date(note.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
