'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PIPELINE_STAGES } from '@/lib/pipeline';
import { csvToRecords } from '@/lib/csv';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { addManualClient, addManualClientsBulk, deleteManualClient } from '@/lib/actions/transactions';

type Row = { id: string; name: string; stage: string; interest: string; lastContactedAt: string; temperature: 'hot' | 'warm' | 'cold' | null; isManual: boolean };

const TEMP_BADGE: Record<string, string> = {
  hot: 'bg-brick/15 text-brick',
  warm: 'bg-sand/25 text-navy',
  cold: 'bg-slate/15 text-slate',
};

function AddClientForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState('buy');
  const [interest, setInterest] = useState('');
  const [stage, setStage] = useState<string>(PIPELINE_STAGES[0]);
  const [temperature, setTemperature] = useState('hot');
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function submit() {
    if (!name.trim()) return;
    setSaving(true);
    const result = await addManualClient({ name, phone, email, type, interest, stage, temperature });
    setSaving(false);
    if (result.ok) {
      onDone();
      router.refresh();
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-stone p-3">
      <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} className="min-w-[140px] flex-1" />
      <Input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-36" />
      <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-44" />
      <Select value={type} onChange={(e) => setType(e.target.value)}>
        <option value="buy">Buy</option>
        <option value="sell">Sell</option>
        <option value="rental">Rent</option>
      </Select>
      <Input placeholder="Interest / area" value={interest} onChange={(e) => setInterest(e.target.value)} className="min-w-[140px] flex-1" />
      <Select value={stage} onChange={(e) => setStage(e.target.value)}>
        {PIPELINE_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
      </Select>
      <Select value={temperature} onChange={(e) => setTemperature(e.target.value)}>
        <option value="hot">Hot</option>
        <option value="warm">Warm</option>
        <option value="cold">Cold</option>
      </Select>
      <Button onClick={submit} className={saving ? 'opacity-60' : ''}>{saving ? 'Adding…' : 'Add'}</Button>
      <button onClick={onDone} className="text-sm text-navy/60 underline hover:no-underline">Cancel</button>
    </div>
  );
}

// CSV columns are matched by header name (case-insensitive), any order, extras ignored: name, phone, email, type, interest, stage, temperature.
function CsvUploadButton({ onDone }: { onDone: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const router = useRouter();

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatus('Uploading…');
    const text = await file.text();
    const records = csvToRecords(text);
    const rows = records.map((r) => ({
      name: r.name ?? '',
      phone: r.phone,
      email: r.email,
      type: r.type,
      interest: r.interest,
      stage: r.stage,
      temperature: r.temperature,
    }));
    const result = await addManualClientsBulk(rows);
    setStatus(result.ok ? `Added ${result.count} client${result.count === 1 ? '' : 's'}.` : result.error);
    if (result.ok) {
      onDone();
      router.refresh();
    }
  }

  return (
    <div className="flex items-center gap-2">
      <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
      <button onClick={() => fileRef.current?.click()} className="text-sm text-navy underline hover:no-underline">Upload CSV</button>
      {status && <span className="text-xs text-navy/60">{status}</span>}
    </div>
  );
}

export function ClientTable({ rows }: { rows: Row[] }) {
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [temp, setTemp] = useState('');
  const [adding, setAdding] = useState(false);
  const router = useRouter();

  const filtered = rows.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
    && (!stage || r.stage === stage)
    && (!temp || r.temperature === temp)
  );

  async function handleDelete(id: string) {
    if (!confirm('Remove this client from your database?')) return;
    const result = await deleteManualClient(id);
    if (result.ok) router.refresh();
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-2.5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients…"
            className="rounded-md border border-stone bg-white px-3.5 py-2 text-sm text-navy placeholder:text-slate"
          />
          <Select value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="">All stages</option>
            {PIPELINE_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select value={temp} onChange={(e) => setTemp(e.target.value)}>
            <option value="">All temperatures</option>
            <option value="hot">Hot</option>
            <option value="warm">Warm</option>
            <option value="cold">Cold</option>
          </Select>
        </div>
        <div className="flex items-center gap-4">
          <CsvUploadButton onDone={() => setAdding(false)} />
          <button onClick={() => setAdding((a) => !a)} className="text-sm text-navy underline hover:no-underline">
            {adding ? 'Cancel' : '+ Add'}
          </button>
        </div>
      </div>

      {adding && <AddClientForm onDone={() => setAdding(false)} />}

      <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr_0.8fr_auto] px-1 pb-3 text-xs font-medium uppercase tracking-wide text-navy/50">
        <div>Client</div><div>Stage</div><div>Interest</div><div>Last Activity</div><div>Temp</div><div />
      </div>
      {filtered.length === 0 && <p className="py-6 text-center text-sm text-stone">No clients match.</p>}
      {filtered.map((r) => (
        <div key={r.id} className="relative grid grid-cols-[1.4fr_1fr_1fr_1fr_0.8fr_auto] items-center border-t border-stone px-1 py-3.5 text-sm text-navy hover:bg-stone/10">
          <Link href={`/dashboard/clients/${r.id}`} className="absolute inset-0" aria-label={r.name} />
          <span>{r.name}</span>
          <span>{r.stage}</span>
          <span className="text-navy/70">{r.interest}</span>
          <span className="text-navy/60">{new Date(r.lastContactedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
          <span>
            {r.temperature && (
              <span className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${TEMP_BADGE[r.temperature]}`}>{r.temperature}</span>
            )}
          </span>
          <div>
            {r.isManual && (
              <button onClick={() => handleDelete(r.id)} className="relative text-xs text-brick underline hover:no-underline">Remove</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
