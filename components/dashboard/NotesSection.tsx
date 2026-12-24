'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addNote } from '@/lib/actions/transactions';

type Note = { id: string; body: string; createdAt: string; authorName: string | null };

const QUICK_NOTES = [
  'Called client — discussed shortlisted units & pricing.',
  'Shared e-brochure & financing estimate on WhatsApp.',
  'Confirmed private show-gallery viewing appointment.',
];

export function NotesSection({ transactionId, notes: initialNotes }: { transactionId: string; notes: Note[] }) {
  const [notes, setNotes] = useState(initialNotes);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function submitBody(rawBody: string) {
    const body = rawBody.trim();
    if (!body) return;
    setSubmitting(true);
    setError(null);
    const result = await addNote(transactionId, body);
    setSubmitting(false);
    if (result.ok) {
      setNotes((prev) => [{ id: crypto.randomUUID(), body, createdAt: new Date().toISOString(), authorName: 'You' }, ...prev]);
      setDraft('');
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {QUICK_NOTES.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={submitting}
            onClick={() => submitBody(preset)}
            className="cursor-pointer rounded-full bg-bone/75 px-3 py-1 text-[11px] text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood disabled:opacity-50"
          >
            + {preset}
          </button>
        ))}
      </div>

      <div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Log call summary, client feedback, unit preference, or next follow-up step…"
          rows={3}
          className="w-full rounded-xl bg-bone/55 px-3.5 py-2.5 text-xs leading-relaxed text-onyx hairline-border placeholder:text-onyx/45 focus:border-oxblood focus:outline-none"
        />
        {error && <p className="mt-1.5 text-xs text-oxblood">{error}</p>}
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            onClick={() => submitBody(draft)}
            disabled={submitting || !draft.trim()}
            className="cursor-pointer rounded-lg bg-oxblood px-4 py-2.5 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Log Interaction Note'}
          </button>
        </div>
      </div>

      <div className="divide-y divide-line">
        {notes.length === 0 ? (
          <p className="py-3 text-xs text-onyx/55">No interaction notes recorded yet.</p>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="py-3.5 text-xs">
              <p className="leading-relaxed text-onyx">{note.body}</p>
              <p className="mt-1 text-[11px] text-onyx/55">
                {note.authorName ? `${note.authorName} · ` : ''}
                {new Date(note.createdAt).toLocaleString('en-MY', {
                  day: '2-digit',
                  month: 'short',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
