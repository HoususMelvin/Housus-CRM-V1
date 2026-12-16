"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { PRICE_RANGES, SIZE_RANGES, STUDIO_FILTER, type PropertyFilters } from "@/data/properties";
import { REGIONS, type Region } from "@/data/regions";
import { useG3ClipPath } from "@/lib/g3";

type Props = {
  value: PropertyFilters;
  onChange: (next: PropertyFilters) => void;
  /** Pass this on a page that filters live (/properties): the last button says "Reset filters" while a filter is set and "Search" otherwise. Leave it out on the homepage: the button always says "Search". */
  onReset?: () => void;
  /** "row" = the /properties layout (copied from serhant.com/home-search/listings): one line of button-style dropdowns, Region first. Default "bar" = the homepage hero box. */
  layout?: "bar" | "row";
  /** Row layout only: how many listings match, shown on the phone pop-up's "Show N properties" button. */
  count?: number;
  /** Apply G3 continuous (squircle) corner geometry to the bar container. */
  g3?: boolean;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="rounded-xl px-4 py-2 hover:bg-paper">
      <span className="block text-xs font-medium text-muted">{label}</span>
      {/* The arrow is our own icon, 20px in from the right edge (the label's 16px padding + right-1). The browser's own arrow sat right on the edge (C-W-66). */}
      <span className="relative block">
        {children}
        <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
      </span>
    </label>
  );
}

// One dropdown in the /properties row: looks like a button. In the phone pop-up (stacked) it is full width with its label shown above it.
function Pill({ label, active, stacked, children }: { label: string; active: boolean; stacked: boolean; children: React.ReactNode }) {
  return (
    <label className={stacked ? "block" : "relative block shrink-0"}>
      <span className={stacked ? "mb-2 block text-sm font-medium text-muted" : "sr-only"}>{label}</span>
      <span className="relative block">
        {children}
        <ChevronDown
          className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${active ? "text-white/80" : "text-muted"}`}
          aria-hidden
        />
      </span>
    </label>
  );
}

// The one filter bar for the site: Price range, Bedrooms, Size (+ Region in the /properties row). Used by the homepage hero and by /properties.
// It is a plain GET form: Search sends the values to /properties in the URL. The parent page also reads them live through onChange.
export function PropertyFilterBar({ value, onChange, onReset, layout = "bar", count, g3 = false }: Props) {
  const set = <K extends keyof PropertyFilters>(key: K, v: PropertyFilters[K]) => onChange({ ...value, [key]: v });
  const filtered = value.price !== "any" || value.bedrooms !== 0 || value.size !== "any" || value.region !== "all";
  const [sheet, setSheet] = useState(false);
  const barRef = useRef<HTMLFormElement>(null);
  const submitBtnRef = useRef<HTMLButtonElement>(null);
  const clipPath = useG3ClipPath(barRef, 26, g3 && layout === "bar");
  const btnClipPath = useG3ClipPath(submitBtnRef, 16, g3 && layout === "bar");

  // No page scrolling behind the phone filter pop-up while it is open.
  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheet]);

  if (layout === "row") {
    const activeCount = [value.region !== "all", value.price !== "any", value.bedrooms !== 0, value.size !== "any"].filter(Boolean).length;
    const dropdowns = (stacked: boolean) => {
      const pill = (on: boolean) =>
        `h-12 cursor-pointer appearance-none rounded-lg border pl-4 pr-10 text-[15px] outline-none transition-colors duration-200 ${stacked ? "w-full " : ""}${
          on ? "border-oxblood bg-oxblood text-white" : "border-line bg-surface text-ink hover:border-ink/40"
        }`;
      return (
        <>
          <Pill label="Region" active={value.region !== "all"} stacked={stacked}>
            <select className={pill(value.region !== "all")} value={value.region} onChange={(e) => set("region", e.target.value as Region | "all")}>
              <option value="all">All regions</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  KL {r}
                </option>
              ))}
            </select>
          </Pill>
          <Pill label="Price range" active={value.price !== "any"} stacked={stacked}>
            <select className={pill(value.price !== "any")} value={value.price} onChange={(e) => set("price", e.target.value as PropertyFilters["price"])}>
              {PRICE_RANGES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </Pill>
          <Pill label="Bedrooms" active={value.bedrooms !== 0} stacked={stacked}>
            <select className={pill(value.bedrooms !== 0)} value={value.bedrooms} onChange={(e) => set("bedrooms", Number(e.target.value))}>
              <option value={0}>Any bedrooms</option>
              <option value={STUDIO_FILTER}>Studio</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}+ bedrooms
                </option>
              ))}
            </select>
          </Pill>
          <Pill label="Size" active={value.size !== "any"} stacked={stacked}>
            <select className={pill(value.size !== "any")} value={value.size} onChange={(e) => set("size", e.target.value as PropertyFilters["size"])}>
              {SIZE_RANGES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </Pill>
        </>
      );
    };
    return (
      <form action="/properties" className="min-w-0 flex-1 text-ink" onSubmit={(e) => e.preventDefault()}>
        {/* From 1024px: one row of dropdowns. */}
        <div className="hidden items-center gap-2 lg:flex">
          {dropdowns(false)}
          {onReset && filtered && (
            <button type="button" onClick={onReset} className="h-12 shrink-0 whitespace-nowrap rounded-lg px-4 text-[15px] text-muted underline-offset-4 hover:text-ink hover:underline">
              Reset filters
            </button>
          )}
        </div>

        {/* Below 1024px: one Filters button that opens a full-screen pop-up with the same dropdowns (copied from Serhant's phone layout). */}
        <button
          type="button"
          onClick={() => setSheet(true)}
          className={`flex h-12 w-full items-center justify-center gap-2 rounded-lg border text-[15px] font-medium lg:hidden ${
            activeCount ? "border-oxblood bg-oxblood text-white" : "border-line bg-surface text-ink"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filters{activeCount ? ` (${activeCount})` : ""}
        </button>
        {/* Rendered at the end of <body>: the sticky filter row is its own layer under the navigation bar, so inside it the pop-up would sit behind the bar. */}
        {sheet && createPortal(
          <div className="fixed inset-0 z-50 flex flex-col bg-paper lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
              <p className="text-lg font-medium">Filters</p>
              <button type="button" onClick={() => setSheet(false)} className="flex h-11 w-11 items-center justify-center" aria-label="Close filters">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6">{dropdowns(true)}</div>
            <div className="flex shrink-0 gap-3 border-t border-line p-4">
              {onReset && (
                <button type="button" onClick={onReset} disabled={!filtered} className="h-12 flex-1 rounded-lg border border-line bg-surface font-medium disabled:opacity-40">
                  Reset filters
                </button>
              )}
              <button type="button" onClick={() => setSheet(false)} className="h-12 flex-1 rounded-lg bg-ink font-medium text-white">
                {count === undefined ? "Done" : `Show ${count} ${count === 1 ? "property" : "properties"}`}
              </button>
            </div>
          </div>,
          document.body,
        )}
      </form>
    );
  }

  const select = "w-full cursor-pointer appearance-none bg-transparent py-1 pr-10 text-[15px] outline-none";

  const bar = (
    <form
      ref={barRef}
      action="/properties"
      style={g3 && clipPath ? { clipPath } : undefined}
      className={`mx-auto grid w-full max-w-4xl gap-2 bg-surface p-2 text-left text-ink sm:grid-cols-[1fr_1fr_1fr_auto] ${
        g3 && clipPath ? "" : "rounded-2xl"
      }${g3 ? "" : " shadow-2xl"}`}
    >
      <Field label="Price range">
        <select name="price" className={select} value={value.price} onChange={(e) => set("price", e.target.value as PropertyFilters["price"])}>
          {PRICE_RANGES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Bedrooms">
        <select name="bedrooms" className={select} value={value.bedrooms} onChange={(e) => set("bedrooms", Number(e.target.value))}>
          <option value={0}>Any</option>
          <option value={STUDIO_FILTER}>Studio</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}+ bedrooms
            </option>
          ))}
        </select>
      </Field>
      <Field label="Size">
        <select name="size" className={select} value={value.size} onChange={(e) => set("size", e.target.value as PropertyFilters["size"])}>
          {SIZE_RANGES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </Field>
      {onReset && filtered ? (
        <button
          ref={submitBtnRef}
          type="button"
          onClick={onReset}
          style={g3 && btnClipPath ? { clipPath: btnClipPath } : undefined}
          className={`flex min-h-14 min-w-36 items-center justify-center self-stretch bg-accent px-7 font-medium text-white transition-colors duration-200 hover:bg-accent-dark ${
            g3 && btnClipPath ? "" : "rounded-xl"
          }`}
        >
          Reset filters
        </button>
      ) : (
        <button
          ref={submitBtnRef}
          type="submit"
          style={g3 && btnClipPath ? { clipPath: btnClipPath } : undefined}
          className={`flex min-h-14 min-w-36 items-center justify-center gap-2 self-stretch bg-accent px-7 font-medium text-white transition-colors duration-200 hover:bg-accent-dark ${
            g3 && btnClipPath ? "" : "rounded-xl"
          }`}
        >
          <Search className="h-4 w-4" aria-hidden /> Search
        </button>
      )}
    </form>
  );

  if (g3) {
    return <div className="mx-auto w-full max-w-4xl drop-shadow-[0_25px_25px_rgb(0_0_0/0.25)]">{bar}</div>;
  }

  return bar;
}
