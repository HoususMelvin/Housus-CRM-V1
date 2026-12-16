"use client";

import { type StaticImageData } from "next/image";
import { AgentPhoto } from "@/components/agents/AgentPhoto";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  MessageCircle,
  Phone,
  Star,
  Video,
} from "lucide-react";
import { AGENCY, cn, whatsappLink } from "@/lib/utils";

type TourType = "In-person" | "Virtual";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatDisplayDate(d: Date) {
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function CalendarPopover({
  today,
  selectedDate,
  viewMonth,
  onChangeMonth,
  onSelectDate,
}: {
  today: Date;
  selectedDate: Date;
  viewMonth: Date;
  onChangeMonth: (d: Date) => void;
  onSelectDate: (d: Date) => void;
}) {
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const canGoPrev = year > today.getFullYear() || month > today.getMonth();

  const cells: (Date | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];

  return (
    <div className="absolute left-0 top-full z-30 mt-2 w-72 rounded-xl border border-line bg-surface p-3 shadow-lg sm:left-auto sm:right-0">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => onChangeMonth(new Date(year, month - 1, 1))}
          aria-label="Previous month"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink hover:bg-paper disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-medium text-ink">
          {viewMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
        </span>
        <button
          type="button"
          onClick={() => onChangeMonth(new Date(year, month + 1, 1))}
          aria-label="Next month"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink hover:bg-paper"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted">
        {WEEKDAYS.map((w) => (
          <span key={w} className="py-1">
            {w}
          </span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-0.5 text-center text-xs">
        {cells.map((cell, idx) => {
          if (!cell) return <span key={`empty-${idx}`} />;
          const isPast = cell < today;
          const isSelected = isSameDay(cell, selectedDate);
          const isToday = isSameDay(cell, today);
          return (
            <button
              key={cell.toISOString()}
              type="button"
              disabled={isPast}
              onClick={() => onSelectDate(cell)}
              className={cn(
                "flex h-8 w-full items-center justify-center rounded-md transition-colors",
                isSelected
                  ? "bg-ink font-medium text-white"
                  : isPast
                    ? "cursor-not-allowed text-muted/35"
                    : "text-ink hover:bg-paper",
                isToday && !isSelected && "ring-1 ring-ink/30",
              )}
            >
              {cell.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type Props = {
  propertyName: string;
  agent: {
    name: string;
    ren: string;
    photo: StaticImageData | string;
    phone?: string;
  };
  hasReviews: boolean;
};

export function AgentTourCard({ propertyName, agent, hasReviews }: Props) {
  const [today] = useState(() => startOfDay(new Date()));
  const [selectedDate, setSelectedDate] = useState<Date>(() => startOfDay(new Date()));
  const [viewMonth, setViewMonth] = useState<Date>(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [tourType, setTourType] = useState<TourType>("In-person");
  const compactCalRef = useRef<HTMLDivElement>(null);
  const wideCalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!calendarOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inCompact = compactCalRef.current?.contains(target);
      const inWide = wideCalRef.current?.contains(target);
      if (!inCompact && !inWide) {
        setCalendarOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCalendarOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [calendarOpen]);

  const firstName = agent.name.split(" ")[0];
  const dateLabel = formatDisplayDate(selectedDate);
  const tourMessage = `Hi ${firstName}, I'd like to book a ${tourType.toLowerCase()} tour of ${propertyName} on ${dateLabel}.`;
  const selectDate = (d: Date) => {
    setSelectedDate(d);
    setCalendarOpen(false);
  };

  return (
    <>
      {/* Mobile & regular screens (< xl): clean stacked white card */}
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-7 xl:hidden">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
              <AgentPhoto src={agent.photo} alt={agent.name} fill skipWhiten={["melvin teh", "christine cheng", "jonathan cheng"].includes(agent.name.toLowerCase())} placeholder={typeof agent.photo === "string" ? undefined : "blur"} sizes="256px" quality={95} className="object-cover object-top" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-serif text-2xl font-medium leading-tight text-ink">{agent.name}</p>
                {hasReviews && (
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-paper/50 px-2.5 py-0.5 text-xs font-medium text-ink"
                    aria-label="5.0 out of 5 stars on Google"
                  >
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />
                    5.0
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">Registered Estate Negotiator · {agent.ren}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={whatsappLink(`Hi ${firstName}, I'm interested in ${propertyName}.`, agent.phone)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Message ${agent.name} on WhatsApp`}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 font-display text-xs font-medium tracking-wide text-white transition-colors hover:bg-accent-dark"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
            </a>
            <a
              href={agent.phone ? `tel:${agent.phone.replace(/\D/g, "")}` : AGENCY.phoneHref}
              aria-label={agent.phone ? `Call ${agent.phone}` : `Call ${AGENCY.phoneDisplay}`}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-4 font-display text-xs font-medium tracking-wide text-ink transition-colors hover:border-ink/40"
            >
              <Phone className="h-4 w-4" aria-hidden /> Call
            </a>
          </div>
        </div>

        <div className="my-5 h-px bg-line/70" />

        <div className="grid items-center gap-2 rounded-xl border border-line/70 bg-paper/45 p-2 sm:grid-cols-2 lg:grid-cols-[auto_1fr_auto]">
          <div role="radiogroup" aria-label="Tour type" className="grid grid-cols-2 gap-1 rounded-lg bg-accent-soft/75 p-1">
            {(
              [
                { value: "In-person", Icon: Home },
                { value: "Virtual", Icon: Video },
              ] as const
            ).map(({ value, Icon }) => {
              const active = tourType === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTourType(value)}
                  className={cn(
                    "flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] transition-all",
                    active ? "bg-surface font-medium text-ink shadow-sm" : "text-muted hover:text-ink",
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>{value}</span>
                </button>
              );
            })}
          </div>

          <div ref={compactCalRef} className="relative">
            <button
              type="button"
              aria-expanded={calendarOpen}
              aria-label="Choose tour date"
              onClick={() => setCalendarOpen((o) => !o)}
              className="flex h-12 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 text-left transition-colors hover:border-ink/40 focus:border-ink focus:outline-none"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Calendar className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                <span className="min-w-0">
                  <span className="block font-display text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
                    Tour date
                  </span>
                  <span className="block truncate whitespace-nowrap text-[13px] font-medium text-ink" suppressHydrationWarning>
                    {dateLabel}
                  </span>
                </span>
              </span>
              <ChevronDown
                className={cn("h-4 w-4 shrink-0 text-muted transition-transform duration-200", calendarOpen && "rotate-180")}
                aria-hidden
              />
            </button>

            {calendarOpen && (
              <CalendarPopover
                today={today}
                selectedDate={selectedDate}
                viewMonth={viewMonth}
                onChangeMonth={setViewMonth}
                onSelectDate={selectDate}
              />
            )}
          </div>

          <a
            href={whatsappLink(tourMessage, agent.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-5 font-display text-[13px] font-medium tracking-wide text-white transition-colors hover:bg-accent-dark sm:col-span-2 lg:col-span-1"
          >
            Confirm Tour <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </div>

      {/* Large screens (xl+): two-tone editorial split card */}
      <div className="hidden rounded-2xl border border-line bg-surface xl:grid xl:grid-cols-[0.82fr_1.18fr]">
        {/* Left: Onyx Tour Guide Panel */}
        <div className="flex flex-col justify-between rounded-l-2xl bg-onyx p-7 text-paper">
          <div>
            <p className="font-display text-[11px] font-medium uppercase tracking-[0.18em] text-taupe">
              Your tour guide
            </p>

            <div className="mt-5 flex items-center gap-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                <AgentPhoto src={agent.photo} alt={agent.name} fill skipWhiten={["melvin teh", "christine cheng", "jonathan cheng"].includes(agent.name.toLowerCase())} placeholder={typeof agent.photo === "string" ? undefined : "blur"} sizes="256px" quality={95} className="object-cover object-top" />
              </div>
              <div>
                <p className="font-serif text-2xl font-medium leading-tight text-paper">{agent.name}</p>
                <p className="mt-1 text-xs text-paper/80">Registered Estate Negotiator</p>
                <p className="text-xs text-taupe">{agent.ren}</p>
                {hasReviews && (
                  <div className="mt-2 flex items-center gap-1.5" role="img" aria-label="5.0 out of 5 stars on Google">
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-paper/85">5.0 Rating</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-paper/15 pt-5">
            <p className="text-xs text-taupe">Prefer instant messaging or a quick call?</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <a
                href={whatsappLink(`Hi ${firstName}, I'm interested in ${propertyName}.`, agent.phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-paper px-4 font-display text-[13px] font-medium tracking-wide text-ink transition-colors hover:bg-surface"
              >
                <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
              </a>
              <a
                href={agent.phone ? `tel:${agent.phone.replace(/\D/g, "")}` : AGENCY.phoneHref}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-paper/20 bg-paper/[0.08] px-4 font-display text-[13px] font-medium tracking-wide text-paper transition-colors hover:bg-paper/15"
              >
                <Phone className="h-4 w-4" aria-hidden /> Call
              </a>
            </div>
          </div>
        </div>

        {/* Right: White Editorial Booking Panel */}
        <div className="flex flex-col justify-between rounded-r-2xl bg-surface p-7 2xl:p-8">
          <div>
            <p className="font-display text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
              Private viewing
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Choose a date and whether you&apos;d like an in-person or virtual tour of {propertyName}.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div>
                <p className="mb-2.5 font-display text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                  Tour experience
                </p>
                <div className="space-y-2.5">
                  {(
                    [
                      { value: "In-person", label: "In-person tour", Icon: Home },
                      { value: "Virtual", label: "Virtual tour", Icon: Video },
                    ] as const
                  ).map(({ value, label, Icon }) => {
                    const active = tourType === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setTourType(value)}
                        className={cn(
                          "flex h-12 w-full items-center justify-between rounded-lg px-3.5 text-left text-sm transition-colors",
                          active
                            ? "border-2 border-ink bg-surface font-medium text-ink"
                            : "border border-line bg-surface text-muted hover:border-ink/30 hover:text-ink",
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden />
                          <span>{label}</span>
                        </span>
                        {active && <span className="h-2 w-2 rounded-full bg-ink" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2.5 font-display text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                  Select date
                </p>
                <div ref={wideCalRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={calendarOpen}
                    aria-label="Choose tour date"
                    onClick={() => setCalendarOpen((o) => !o)}
                    className="flex h-[106px] w-full flex-col justify-between rounded-lg border border-line bg-surface p-3.5 text-left transition-colors hover:border-ink/40 focus:border-ink focus:outline-none"
                  >
                    <span className="flex w-full items-center justify-between text-xs text-muted">
                      <span>Scheduled Day</span>
                      <Calendar className="h-4 w-4 shrink-0" aria-hidden />
                    </span>
                    <span className="font-serif text-xl font-medium leading-tight text-ink" suppressHydrationWarning>
                      {dateLabel}
                    </span>
                    <span className="text-xs text-muted underline underline-offset-4">Click to change date</span>
                  </button>

                  {calendarOpen && (
                    <CalendarPopover
                      today={today}
                      selectedDate={selectedDate}
                      viewMonth={viewMonth}
                      onChangeMonth={setViewMonth}
                      onSelectDate={selectDate}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          <a
            href={whatsappLink(tourMessage, agent.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-accent font-display text-[13px] font-medium tracking-wide text-white transition-colors hover:bg-accent-dark"
          >
            Confirm Tour <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </div>
    </>
  );
}
