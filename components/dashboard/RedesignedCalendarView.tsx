"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/SiteButton";
import { addAppointment, updateAppointment } from "@/lib/actions/appointments";
import type { Appointment, AppointmentType } from "@/data/dashboard";

type View = "day" | "week" | "month" | "year";

const TYPE_BADGE: Record<AppointmentType, string> = {
  viewing: "bg-oxblood/12 text-oxblood",
  call: "bg-ink/10 text-ink",
  meeting: "bg-taupe/30 text-ink",
  task: "bg-accent-soft text-ink",
};

const TYPE_OPTIONS: { value: AppointmentType; label: string }[] = [
  { value: "viewing", label: "Viewing" },
  { value: "call", label: "Call" },
  { value: "meeting", label: "Meeting" },
  { value: "task", label: "Task" },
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
  return d.toLocaleDateString("en-CA");
}

function toTimeInputValue(d: Date) {
  return d.toTimeString().slice(0, 5);
}

function AppointmentForm({
  initialTitle = "",
  initialType = "viewing",
  initialDate,
  onSubmit,
  onCancel,
}: {
  initialTitle?: string;
  initialType?: AppointmentType;
  initialDate: Date;
  onSubmit: (title: string, type: AppointmentType, scheduledAt: Date) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [type, setType] = useState<AppointmentType>(initialType);
  const [date, setDate] = useState(toDateInputValue(initialDate));
  const [time, setTime] = useState(toTimeInputValue(initialDate));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !date || !time) return;
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    onSubmit(title.trim(), type, new Date(year, month - 1, day, hours, minutes));
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-surface p-3.5"
    >
      <input
        placeholder="Title (e.g. Pavilion Square viewing)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        className="field-sm min-w-[180px] flex-1"
      />
      <span className="relative">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as AppointmentType)}
          className="field-sm field-select w-32"
        >
          {TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="field-chevron" aria-hidden />
      </span>
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        required
        className="field-sm w-auto"
      />
      <input
        type="time"
        value={time}
        onChange={(e) => setTime(e.target.value)}
        required
        className="field-sm w-auto"
      />
      <Button type="submit" className="h-9 px-4 text-xs">
        Save
      </Button>
      <button
        type="button"
        onClick={onCancel}
        className="px-2 text-xs font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
      >
        Cancel
      </button>
    </form>
  );
}

export function CalendarView({ initialAppointments }: { initialAppointments: Appointment[] }) {
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [view, setView] = useState<View>("week");
  const [selected, setSelected] = useState(() => new Date());
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const today = new Date();

  function shift(amount: number) {
    const d = new Date(selected);
    if (view === "day") d.setDate(d.getDate() + amount);
    else if (view === "week") d.setDate(d.getDate() + amount * 7);
    else if (view === "month") d.setMonth(d.getMonth() + amount);
    else d.setFullYear(d.getFullYear() + amount);
    setSelected(d);
  }

  const router = useRouter();

  async function handleAdd(title: string, type: AppointmentType, scheduledAt: Date) {
    const res = await addAppointment(title, type, scheduledAt.toISOString());
    if (!res.ok) return;
    setAppointments((prev) => [
      ...prev,
      {
        id: `apt-${Date.now()}`,
        title,
        type,
        scheduledAt: scheduledAt.toISOString(),
      },
    ]);
    setAdding(false);
    router.refresh();
  }

  async function handleUpdate(id: string, title: string, type: AppointmentType, scheduledAt: Date) {
    const res = await updateAppointment(id, title, type, scheduledAt.toISOString());
    if (!res.ok) return;
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, title, type, scheduledAt: scheduledAt.toISOString() } : a,
      ),
    );
    setEditingId(null);
    router.refresh();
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
    view === "day"
      ? selected.toLocaleDateString("en-US", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : view === "week"
        ? (() => {
            const s = startOfWeek(selected);
            const e = new Date(s);
            e.setDate(e.getDate() + 6);
            return `${s.toLocaleDateString("en-US", { day: "numeric", month: "short" })} – ${e.toLocaleDateString("en-US", { day: "numeric", month: "short" })}`;
          })()
        : view === "month"
          ? selected.toLocaleDateString("en-US", { month: "long", year: "numeric" })
          : String(selected.getFullYear());

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous"
            className="rounded-md border border-line bg-surface p-1.5 text-muted transition-colors hover:border-taupe hover:text-ink"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <p className="min-w-[155px] text-center font-serif text-lg text-ink">{label}</p>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next"
            className="rounded-md border border-line bg-surface p-1.5 text-muted transition-colors hover:border-taupe hover:text-ink"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Date())}
            className="ml-2 text-xs font-medium uppercase tracking-[0.14em] text-oxblood underline-offset-4 hover:underline"
          >
            Today
          </button>
        </div>

        <div className="flex gap-1 rounded-lg border border-line bg-surface p-1">
          {(["day", "week", "month", "year"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                view === v ? "bg-mahogany text-[#E8DED2]" : "text-muted hover:text-ink"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "week" && (
        <div className="mb-7 grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(startOfWeek(selected));
            d.setDate(d.getDate() + i);
            const isSelected = sameDay(d, selected);
            const isToday = sameDay(d, today);
            const hasAppointments = appointmentsByDay.has(d.toDateString());
            return (
              <button
                key={d.toISOString()}
                type="button"
                onClick={() => setSelected(d)}
                className={`flex flex-col items-center gap-1.5 rounded-xl border py-3 transition-colors ${
                  isSelected
                    ? "border-mahogany bg-mahogany text-[#E8DED2]"
                    : "border-line bg-surface text-ink hover:border-taupe"
                } ${isToday && !isSelected ? "ring-1 ring-oxblood" : ""}`}
              >
                <span className="text-[11px] uppercase opacity-70">
                  {d.toLocaleDateString("en-US", { weekday: "short" })}
                </span>
                <span className="font-serif text-base">{d.getDate()}</span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    hasAppointments
                      ? isSelected
                        ? "bg-[#E8DED2]"
                        : "bg-oxblood"
                      : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      {view === "month" && (
        <MonthGrid
          selected={selected}
          today={today}
          appointmentsByDay={appointmentsByDay}
          onSelect={setSelected}
        />
      )}

      {view === "year" && (
        <YearGrid
          selected={selected}
          today={today}
          appointmentsByDay={appointmentsByDay}
          onSelect={(d) => {
            setSelected(d);
            setView("day");
          }}
        />
      )}

      {(view === "day" || view === "week" || view === "month") && (
        <>
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">
              {selected.toLocaleDateString("en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
            <button
              type="button"
              onClick={() => {
                setAdding((a) => !a);
                setEditingId(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.14em] text-oxblood underline-offset-4 hover:underline"
            >
              {adding ? (
                "Cancel"
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                  Add
                </>
              )}
            </button>
          </div>

          {adding && (
            <AppointmentForm
              initialDate={selected}
              onSubmit={handleAdd}
              onCancel={() => setAdding(false)}
            />
          )}

          <div className="mt-4 flex flex-col gap-2.5">
            {dayAppointments.length === 0 && (
              <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
                Nothing scheduled for this day.
              </p>
            )}
            {dayAppointments.map((a) =>
              editingId === a.id ? (
                <AppointmentForm
                  key={a.id}
                  initialTitle={a.title}
                  initialType={a.type}
                  initialDate={new Date(a.scheduledAt)}
                  onSubmit={(title, type, scheduledAt) =>
                    handleUpdate(a.id, title, type, scheduledAt)
                  }
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setEditingId(a.id);
                    setAdding(false);
                  }}
                  className="flex items-center gap-4 rounded-xl border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-taupe"
                >
                  <span className="w-16 flex-shrink-0 text-sm text-muted">
                    {new Date(a.scheduledAt).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                  <span
                    className={`rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                      TYPE_BADGE[a.type] ?? "bg-accent-soft text-ink"
                    }`}
                  >
                    {a.type}
                  </span>
                  <span className="flex-1 text-sm text-ink">{a.title}</span>
                </button>
              ),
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
  const weeks = Math.ceil(
    (monthStart.getDay() +
      new Date(selected.getFullYear(), selected.getMonth() + 1, 0).getDate()) /
      7,
  );
  const days = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <div className="mb-7 rounded-xl border border-line bg-surface p-4">
      <div className="grid grid-cols-7 gap-2 text-center text-[11px] uppercase tracking-wider text-muted">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <span key={d}>{d}</span>
        ))}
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
              type="button"
              onClick={() => onSelect(d)}
              className={`flex flex-col items-center gap-1 rounded-lg py-2.5 transition-colors ${
                isSelected
                  ? "bg-mahogany text-[#E8DED2]"
                  : inMonth
                    ? "bg-paper/60 text-ink hover:bg-paper"
                    : "bg-transparent text-muted/40"
              } ${isToday && !isSelected ? "ring-1 ring-oxblood" : ""}`}
            >
              <span className="font-serif text-sm">{d.getDate()}</span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  count > 0
                    ? isSelected
                      ? "bg-[#E8DED2]"
                      : "bg-oxblood"
                    : "bg-transparent"
                }`}
              />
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
    <div className="mb-7 grid grid-cols-2 gap-6 rounded-xl border border-line bg-surface p-5 sm:grid-cols-3">
      {months.map((m) => {
        const monthStart = new Date(selected.getFullYear(), m, 1);
        const gridStart = startOfWeek(monthStart);
        const weeks = Math.ceil(
          (monthStart.getDay() +
            new Date(selected.getFullYear(), m + 1, 0).getDate()) /
            7,
        );
        const days = Array.from({ length: weeks * 7 }, (_, i) => {
          const d = new Date(gridStart);
          d.setDate(d.getDate() + i);
          return d;
        });
        return (
          <div key={m}>
            <p className="mb-1.5 text-center text-xs font-medium uppercase tracking-[0.14em] text-muted">
              {monthStart.toLocaleDateString("en-US", { month: "long" })}
            </p>
            <div className="grid grid-cols-7 gap-0.5">
              {days.map((d) => {
                const inMonth = d.getMonth() === m;
                const isToday = sameDay(d, today);
                const hasAppointments = appointmentsByDay.has(d.toDateString());
                return (
                  <button
                    key={d.toISOString()}
                    type="button"
                    onClick={() => onSelect(d)}
                    className={`flex h-6 items-center justify-center rounded text-[10px] transition-colors ${
                      inMonth ? "text-ink hover:bg-paper" : "text-muted/30"
                    } ${
                      isToday
                        ? "bg-mahogany text-[#E8DED2]"
                        : hasAppointments
                          ? "bg-oxblood/15 font-medium text-oxblood"
                          : ""
                    }`}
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
