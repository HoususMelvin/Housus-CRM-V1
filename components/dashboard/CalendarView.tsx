'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { addAppointment, updateAppointment } from '@/lib/actions/appointments';

type Appointment = { id: string; title: string; type: string; scheduledAt: string };
type View = 'day' | 'week' | 'month' | 'year';

const TYPE_BADGE: Record<string, string> = {
  viewing: 'bg-brick/15 text-brick',
  call: 'bg-slate/15 text-[#5A6B84]',
  meeting: 'bg-sand/25 text-navy',
  task: 'bg-navy/10 text-navy',
};

const TYPE_OPTIONS = [
  { value: 'call', label: 'Call' },
  { value: 'viewing', label: 'Viewing' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'task', label: 'Task' },
];

function sameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString();
}

function startOfWeek(d: Date) {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  s.setDate(s.getDate() - s.getDay());
  return s;
}

function toDateInputValue(d: Date) {
  return d.toLocaleDateString('en-CA');
}

function toTimeInputValue(d: Date) {
  return d.toTimeString().slice(0, 5);
}

function AppointmentForm({
  initialTitle = '',
  initialType = 'call',
  initialDate,
  onSubmit,
  onCancel,
}: {
  initialTitle?: string;
  initialType?: string;
  initialDate: Date;
  onSubmit: (title: string, type: string, scheduledAt: Date) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [type, setType] = useState(initialType);
  const [date, setDate] = useState(toDateInputValue(initialDate));
  const [time, setTime] = useState(toTimeInputValue(initialDate));

  function submit() {
    if (!title.trim() || !date || !time) return;
    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    onSubmit(title, type, new Date(year, month - 1, day, hours, minutes));
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-stone p-3">
      <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="min-w-[160px] flex-1" />
      <Select value={type} onChange={(e) => setType(e.target.value)}>
        {TYPE_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </Select>
      <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      <Button onClick={submit}>Save</Button>
      <button onClick={onCancel} className="text-sm text-navy/60 underline hover:no-underline">Cancel</button>
    </div>
  );
}

export function CalendarView({ appointments }: { appointments: Appointment[] }) {
  const [view, setView] = useState<View>('week');
  const [selected, setSelected] = useState(new Date());
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const router = useRouter();

  const today = new Date();

  function goto(d: Date) {
    setSelected(d);
  }

  function shift(amount: number) {
    const d = new Date(selected);
    if (view === 'day') d.setDate(d.getDate() + amount);
    else if (view === 'week') d.setDate(d.getDate() + amount * 7);
    else if (view === 'month') d.setMonth(d.getMonth() + amount);
    else d.setFullYear(d.getFullYear() + amount);
    setSelected(d);
  }

  async function handleAdd(title: string, type: string, scheduledAt: Date) {
    const result = await addAppointment(title, type, scheduledAt.toISOString());
    if (result.ok) {
      setAdding(false);
      router.refresh();
    }
  }

  async function handleUpdate(id: string, title: string, type: string, scheduledAt: Date) {
    const result = await updateAppointment(id, title, type, scheduledAt.toISOString());
    if (result.ok) {
      setEditingId(null);
      router.refresh();
    }
  }

  const dayAppointments = appointments
    .filter((a) => sameDay(new Date(a.scheduledAt), selected))
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));

  const appointmentsByDay = new Map<string, Appointment[]>();
  for (const a of appointments) {
    const key = new Date(a.scheduledAt).toDateString();
    if (!appointmentsByDay.has(key)) appointmentsByDay.set(key, []);
    appointmentsByDay.get(key)!.push(a);
  }

  const label =
    view === 'day'
      ? selected.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : view === 'week'
      ? (() => {
          const s = startOfWeek(selected);
          const e = new Date(s); e.setDate(e.getDate() + 6);
          return `${s.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })} – ${e.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}`;
        })()
      : view === 'month'
      ? selected.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : String(selected.getFullYear());

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => shift(-1)} className="text-navy/60 hover:text-navy" aria-label="Previous">←</button>
          <p className="min-w-[140px] font-serif text-lg text-navy">{label}</p>
          <button onClick={() => shift(1)} className="text-navy/60 hover:text-navy" aria-label="Next">→</button>
          <button onClick={() => goto(new Date())} className="text-sm text-navy underline hover:no-underline">Today</button>
        </div>
        <div className="flex gap-1 rounded-md border border-stone p-1">
          {(['day', 'week', 'month', 'year'] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded px-3 py-1.5 text-xs font-medium capitalize ${view === v ? 'bg-navy text-ivory' : 'text-navy/60'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === 'week' && (
        <div className="mb-7 grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(startOfWeek(selected));
            d.setDate(d.getDate() + i);
            const isSelected = sameDay(d, selected);
            const hasAppointments = appointmentsByDay.has(d.toDateString());
            return (
              <button
                key={d.toISOString()}
                onClick={() => goto(d)}
                className={`flex flex-col items-center gap-1.5 rounded-md py-3 ${isSelected ? 'bg-navy text-ivory' : 'bg-cream text-navy'}`}
              >
                <span className="text-[11px] uppercase opacity-70">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                <span className="font-serif text-base">{d.getDate()}</span>
                {hasAppointments && <span className={`h-1 w-1 rounded-full ${isSelected ? 'bg-ivory' : 'bg-brick'}`} />}
              </button>
            );
          })}
        </div>
      )}

      {view === 'month' && (
        <MonthGrid selected={selected} today={today} appointmentsByDay={appointmentsByDay} onSelect={goto} />
      )}

      {view === 'year' && (
        <YearGrid
          selected={selected}
          today={today}
          appointmentsByDay={appointmentsByDay}
          onSelect={(d) => { goto(d); setView('day'); }}
        />
      )}

      {(view === 'day' || view === 'week' || view === 'month') && (
        <>
          <div className="flex items-baseline justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-navy/50">
              {selected.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <button onClick={() => { setAdding((a) => !a); setEditingId(null); }} className="text-sm text-navy underline hover:no-underline">
              {adding ? 'Cancel' : '+ Add'}
            </button>
          </div>

          {adding && (
            <AppointmentForm initialDate={selected} onSubmit={handleAdd} onCancel={() => setAdding(false)} />
          )}

          <div className="mt-4 flex flex-col gap-2.5">
            {dayAppointments.length === 0 && <p className="text-sm text-stone">Nothing scheduled today.</p>}
            {dayAppointments.map((a) =>
              editingId === a.id ? (
                <AppointmentForm
                  key={a.id}
                  initialTitle={a.title}
                  initialType={a.type}
                  initialDate={new Date(a.scheduledAt)}
                  onSubmit={(title, type, scheduledAt) => handleUpdate(a.id, title, type, scheduledAt)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <button
                  key={a.id}
                  onClick={() => { setEditingId(a.id); setAdding(false); }}
                  className="flex items-center gap-4 rounded-md border border-stone px-4 py-3.5 text-left hover:border-navy/40"
                >
                  <span className="w-16 flex-shrink-0 text-sm text-navy/60">
                    {new Date(a.scheduledAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </span>
                  <span className={`rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${TYPE_BADGE[a.type] ?? 'bg-stone/40 text-navy'}`}>{a.type}</span>
                  <span className="flex-1 text-sm text-navy">{a.title}</span>
                </button>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}

function MonthGrid({
  selected,
  today,
  appointmentsByDay,
  onSelect,
}: {
  selected: Date;
  today: Date;
  appointmentsByDay: Map<string, Appointment[]>;
  onSelect: (d: Date) => void;
}) {
  const monthStart = new Date(selected.getFullYear(), selected.getMonth(), 1);
  const gridStart = startOfWeek(monthStart);
  const weeks = Math.ceil((monthStart.getDay() + new Date(selected.getFullYear(), selected.getMonth() + 1, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <div className="mb-7">
      <div className="grid grid-cols-7 gap-2 text-center text-[11px] uppercase text-navy/50">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-2">
        {days.map((d) => {
          const inMonth = d.getMonth() === selected.getMonth();
          const isSelected = sameDay(d, selected);
          const isToday = sameDay(d, today);
          const count = appointmentsByDay.get(d.toDateString())?.length ?? 0;
          return (
            <button
              key={d.toISOString()}
              onClick={() => onSelect(d)}
              className={`flex flex-col items-center gap-1 rounded-md py-2.5 ${isSelected ? 'bg-navy text-ivory' : inMonth ? 'bg-cream text-navy' : 'bg-transparent text-navy/30'} ${isToday && !isSelected ? 'ring-1 ring-brick' : ''}`}
            >
              <span className="font-serif text-sm">{d.getDate()}</span>
              {count > 0 && <span className={`h-1 w-1 rounded-full ${isSelected ? 'bg-ivory' : 'bg-brick'}`} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function YearGrid({
  selected,
  today,
  appointmentsByDay,
  onSelect,
}: {
  selected: Date;
  today: Date;
  appointmentsByDay: Map<string, Appointment[]>;
  onSelect: (d: Date) => void;
}) {
  const months = Array.from({ length: 12 }, (_, m) => m);

  return (
    <div className="mb-7 grid grid-cols-2 gap-6 sm:grid-cols-3">
      {months.map((m) => {
        const monthStart = new Date(selected.getFullYear(), m, 1);
        const gridStart = startOfWeek(monthStart);
        const weeks = Math.ceil((monthStart.getDay() + new Date(selected.getFullYear(), m + 1, 0).getDate()) / 7);
        const days = Array.from({ length: weeks * 7 }, (_, i) => {
          const d = new Date(gridStart);
          d.setDate(d.getDate() + i);
          return d;
        });
        return (
          <div key={m}>
            <p className="mb-1.5 text-center text-xs font-medium uppercase tracking-wide text-navy/60">
              {monthStart.toLocaleDateString('en-US', { month: 'long' })}
            </p>
            <div className="grid grid-cols-7 gap-0.5">
              {days.map((d) => {
                const inMonth = d.getMonth() === m;
                const isToday = sameDay(d, today);
                const hasAppointments = appointmentsByDay.has(d.toDateString());
                return (
                  <button
                    key={d.toISOString()}
                    onClick={() => onSelect(d)}
                    className={`flex h-6 items-center justify-center rounded text-[10px] ${inMonth ? 'text-navy' : 'text-navy/25'} ${isToday ? 'bg-navy text-ivory' : hasAppointments ? 'bg-brick/15' : ''}`}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
