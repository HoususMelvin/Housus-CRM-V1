"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { StyledSelect } from "@/components/ui/StyledSelect";
import { addAppointment, deleteAppointment, updateAppointment } from "@/lib/actions/appointments";
import type { Appointment, AppointmentType, DealRecord } from "@/data/dashboard";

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
  initialDealId = "",
  deals = [],
  onSubmit,
  onDelete,
  onCancel,
}: {
  initialTitle?: string;
  initialType?: AppointmentType;
  initialDate: Date;
  initialDealId?: string;
  deals?: DealRecord[];
  onSubmit: (title: string, type: AppointmentType, scheduledAt: Date, dealId: string | null) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [type, setType] = useState<AppointmentType>(initialType);
  const [date, setDate] = useState(toDateInputValue(initialDate));
  const [time, setTime] = useState(toTimeInputValue(initialDate));
  const [dealId, setDealId] = useState(initialDealId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !date || !time) return;
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    onSubmit(title.trim(), type, new Date(year, month - 1, day, hours, minutes), dealId || null);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-3 rounded-xl bg-alabaster/95 p-4 shadow-editorial hairline-border"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          placeholder="Title (e.g. Pavilion Square gallery viewing)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="h-10 min-w-[200px] flex-1 rounded-lg bg-bone/70 px-3.5 text-xs text-onyx hairline-border focus:border-oxblood focus:outline-none"
        />
        <StyledSelect
          value={type}
          onChange={(e) => setType(e.target.value as AppointmentType)}
          className="py-2.5"
        >
          {TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </StyledSelect>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          className="h-10 rounded-lg bg-bone/70 px-3 text-xs text-onyx hairline-border focus:border-oxblood focus:outline-none"
        />
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          required
          className="h-10 rounded-lg bg-bone/70 px-3 text-xs text-onyx hairline-border focus:border-oxblood focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {deals.length > 0 && (
            <StyledSelect
              value={dealId}
              onChange={(e) => setDealId(e.target.value)}
              className="max-w-xs py-2"
            >
              <option value="">Link to Client / Deal (optional)</option>
              {deals
                .filter((d) => !d.isArchived)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.buyer} — {d.property}
                  </option>
                ))}
            </StyledSelect>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-bone px-3 micro-label text-[9px] text-oxblood hairline-border transition hover:bg-oxblood hover:text-[#E8DED2]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="h-9 cursor-pointer px-3 micro-label text-[9px] text-onyx/65 hover:text-onyx hover:underline"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 cursor-pointer rounded-lg bg-oxblood px-4 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany"
          >
            Save
          </button>
        </div>
      </div>
    </form>
  );
}

export function CalendarView({
  initialAppointments,
  deals = [],
  onOpenDeal,
  onToast,
}: {
  initialAppointments: Appointment[];
  deals?: DealRecord[];
  onOpenDeal?: (dealId: string) => void;
  onToast?: (msg: string) => void;
}) {
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [view, setView] = useState<View>("week");
  const [selected, setSelected] = useState(() => new Date());
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    setAppointments(initialAppointments);
  }, [initialAppointments]);

  const today = new Date();

  function shift(amount: number) {
    const d = new Date(selected);
    if (view === "day") d.setDate(d.getDate() + amount);
    else if (view === "week") d.setDate(d.getDate() + amount * 7);
    else if (view === "month") d.setMonth(d.getMonth() + amount);
    else d.setFullYear(d.getFullYear() + amount);
    setSelected(d);
  }

  function dealLabelFor(dealId: string | null): string | null {
    if (!dealId) return null;
    const found = deals.find((d) => d.id === dealId);
    return found ? `${found.buyer} (${found.property})` : null;
  }

  async function handleAdd(title: string, type: AppointmentType, scheduledAt: Date, dealId: string | null) {
    const res = await addAppointment(title, type, scheduledAt.toISOString(), dealId);
    if (!res.ok) {
      onToast?.(res.error);
      return;
    }
    setAppointments((prev) => [
      ...prev,
      {
        id: `apt-${Date.now()}`,
        title,
        type,
        scheduledAt: scheduledAt.toISOString(),
        dealId,
        dealLabel: dealLabelFor(dealId),
      },
    ]);
    setAdding(false);
    onToast?.(`Scheduled "${title}".`);
    router.refresh();
  }

  async function handleUpdate(id: string, title: string, type: AppointmentType, scheduledAt: Date, dealId: string | null) {
    const res = await updateAppointment(id, title, type, scheduledAt.toISOString(), dealId);
    if (!res.ok) {
      onToast?.(res.error);
      return;
    }
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              title,
              type,
              scheduledAt: scheduledAt.toISOString(),
              dealId,
              dealLabel: dealLabelFor(dealId),
            }
          : a,
      ),
    );
    setEditingId(null);
    onToast?.("Appointment updated.");
    router.refresh();
  }

  async function handleDelete(id: string) {
    const res = await deleteAppointment(id);
    if (!res.ok) {
      onToast?.(res.error);
      return;
    }
    setAppointments((prev) => prev.filter((a) => a.id !== id));
    setEditingId(null);
    onToast?.("Appointment removed.");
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
            className="cursor-pointer rounded-md bg-alabaster p-2 text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <p className="min-w-[155px] text-center font-serif text-lg text-onyx">{label}</p>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next"
            className="cursor-pointer rounded-md bg-alabaster p-2 text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Date())}
            className="ml-2 cursor-pointer micro-label text-[9px] text-oxblood hover:underline"
          >
            Today
          </button>
        </div>

        <div className="flex gap-1 rounded-lg bg-alabaster p-1 hairline-border">
          {(["day", "week", "month", "year"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`cursor-pointer rounded-md px-3 py-1.5 micro-label text-[9px] transition-colors ${
                view === v ? "bg-mahogany text-[#E8DED2]" : "text-onyx/65 hover:text-onyx"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "week" && (
        <div className="mb-7 grid grid-cols-7 gap-1.5 sm:gap-2">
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
                className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl py-3 transition-colors ${
                  isSelected
                    ? "bg-mahogany text-[#E8DED2]"
                    : "bg-alabaster/90 text-onyx hairline-border hover:border-oxblood/45"
                } ${isToday && !isSelected ? "ring-1 ring-oxblood" : ""}`}
              >
                <span className="text-[10px] uppercase opacity-70 sm:text-[11px]">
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
          <div className="flex items-center justify-between">
            <p className="micro-label text-oxblood">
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-oxblood px-3.5 py-2 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany"
            >
              {adding ? (
                "Close Form"
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                  Schedule Appointment
                </>
              )}
            </button>
          </div>

          {adding && (
            <AppointmentForm
              initialDate={selected}
              deals={deals}
              onSubmit={handleAdd}
              onCancel={() => setAdding(false)}
            />
          )}

          <div className="mt-4 flex flex-col gap-2.5">
            {dayAppointments.length === 0 && (
              <p className="rounded-xl bg-alabaster/90 p-5 text-xs text-onyx/60 hairline-border">
                Nothing scheduled for this day. Click &ldquo;Schedule Appointment&rdquo; to book a viewing or call.
              </p>
            )}
            {dayAppointments.map((a) =>
              editingId === a.id ? (
                <AppointmentForm
                  key={a.id}
                  initialTitle={a.title}
                  initialType={a.type}
                  initialDate={new Date(a.scheduledAt)}
                  initialDealId={a.dealId ?? ""}
                  deals={deals}
                  onSubmit={(title, type, scheduledAt, dealId) =>
                    handleUpdate(a.id, title, type, scheduledAt, dealId)
                  }
                  onDelete={() => handleDelete(a.id)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-alabaster/95 px-4 py-3.5 shadow-editorial hairline-border transition hover:border-oxblood/45"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(a.id);
                      setAdding(false);
                    }}
                    className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-3 text-left"
                  >
                    <span className="w-16 shrink-0 text-xs font-medium tabular-nums text-onyx/65">
                      {new Date(a.scheduledAt).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 micro-label text-[8px] ${
                        TYPE_BADGE[a.type] ?? "bg-accent-soft text-ink"
                      }`}
                    >
                      {a.type}
                    </span>
                    <span className="min-w-0 flex-1 text-xs font-medium text-onyx">{a.title}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {a.dealId && onOpenDeal && (
                      <button
                        type="button"
                        onClick={() => onOpenDeal(a.dealId!)}
                        className="cursor-pointer rounded-full bg-bone px-2.5 py-1 micro-label text-[8px] text-oxblood hairline-border hover:underline"
                      >
                        {a.dealLabel ?? "Open Client"} →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(a.id);
                        setAdding(false);
                      }}
                      className="cursor-pointer micro-label text-[8px] text-onyx/55 hover:text-oxblood hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                </div>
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
    <div className="mb-7 rounded-xl bg-alabaster/95 p-4 shadow-editorial hairline-border">
      <div className="grid grid-cols-7 gap-2 text-center micro-label text-[9px] text-onyx/55">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2">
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
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg py-2.5 transition-colors ${
                isSelected
                  ? "bg-mahogany text-[#E8DED2]"
                  : inMonth
                    ? "bg-bone/60 text-onyx hover:bg-bone"
                    : "bg-transparent text-onyx/30"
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
    <div className="mb-7 grid grid-cols-1 gap-6 rounded-xl bg-alabaster/95 p-5 shadow-editorial hairline-border sm:grid-cols-2 lg:grid-cols-3">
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
            <p className="mb-1.5 text-center micro-label text-[9px] text-onyx/65">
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
                    className={`flex h-6 cursor-pointer items-center justify-center rounded text-[10px] transition-colors ${
                      inMonth ? "text-onyx hover:bg-bone" : "text-onyx/25"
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
