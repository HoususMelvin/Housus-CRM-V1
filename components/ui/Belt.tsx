"use client";

import { Fragment, forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

// Shared conveyor belt. The rules (see "Conveyor belt + arrows rule" in the Housus CLAUDE.md):
// - drifts right to left on its own, slowly (reverse: left to right);
// - pauses while hovered (unless pauseOnHover is false);
// - an arrow click glides to whole items centred (2 on desktop 1024px+, 1 below), never mid-item,
//   then holds still for 60 s (each further click restarts the 60 s).
// The items are rendered twice so the belt loops without a visible seam. Each item needs a fixed
// width and `shrink-0` from the caller (renderItem), because the belt measures the first one.

export type BeltHandle = { step: (dir: 1 | -1) => void };

const SPEED = 24; // px per second
const RESUME_MS = 60000; // stays still this long after the last arrow click

type BeltProps = {
  count: number; // number of items in one copy of the list
  renderItem: (index: number, isCopy: boolean) => ReactNode; // isCopy = second copy: hide it from screen readers
  fade: string; // edge fade colour, a full Tailwind class that matches the section background, e.g. "from-ink"
  gap?: number; // px between items
  arrows?: "overlay" | "none"; // "none": the caller draws its own arrows and calls ref.step(dir)
  arrowLabels?: [string, string];
  className?: string;
  reverse?: boolean; // drift left to right instead
  pauseOnHover?: boolean; // false: keeps moving under the mouse
};

export const Belt = forwardRef<BeltHandle, BeltProps>(function Belt(
  { count, renderItem, fade, gap = 20, arrows = "overlay", arrowLabels = ["Previous", "Next"], className = "", reverse = false, pauseOnHover = true },
  ref,
) {
  const track = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const target = useRef<number | null>(null);
  const hovering = useRef(false);
  const pausedUntil = useRef(0); // set by arrow clicks

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const el = track.current;
      if (el) {
        if (target.current !== null) {
          pos.current += (target.current - pos.current) * 0.12;
          if (Math.abs(target.current - pos.current) < 0.5) {
            pos.current = target.current;
            target.current = null;
          }
        } else if (!(pauseOnHover && hovering.current) && !reduceMotion && now >= pausedUntil.current) {
          pos.current += (reverse ? -SPEED : SPEED) * dt;
        }
        // Length of one copy of the list (items + gaps), so wrapping keeps items on the same grid.
        const first = el.firstElementChild as HTMLElement | null;
        const half = first ? count * (first.offsetWidth + gap) : 0;
        if (half > 0) {
          if (pos.current >= half) {
            pos.current -= half;
            if (target.current !== null) target.current -= half;
          } else if (pos.current < 0) {
            pos.current += half;
            if (target.current !== null) target.current += half;
          }
        }
        el.style.transform = `translate3d(${-pos.current}px,0,0)`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [count, gap, reverse, pauseOnHover]);

  // Arrow click: glide one item along so that whole items sit centred on screen, then hold still.
  const step = (dir: 1 | -1) => {
    const el = track.current;
    const item = el?.firstElementChild as HTMLElement | null;
    const view = el?.parentElement?.clientWidth ?? 0;
    if (!item || !view) return;
    const w = item.offsetWidth;
    const pitch = w + gap;
    const inView = view >= 1024 ? 2 : 1;
    const groupWidth = inView * w + (inView - 1) * gap;
    const from = target.current ?? pos.current;
    const first = (from + view / 2 - groupWidth / 2) / pitch; // index of the first centred item (fractional)
    const i = dir === 1 ? Math.floor(first + 1e-3) + 1 : Math.ceil(first - 1e-3) - 1;
    target.current = i * pitch + groupWidth / 2 - view / 2;
    pausedUntil.current = performance.now() + RESUME_MS;
  };

  useImperativeHandle(ref, () => ({ step }));

  const arrow =
    "absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-ink shadow-lg transition-transform duration-200 hover:scale-105";

  return (
    <div
      className={`relative ${className}`}
      onMouseEnter={() => (hovering.current = true)}
      onMouseLeave={() => (hovering.current = false)}
      onFocus={() => (hovering.current = true)}
      onBlur={() => (hovering.current = false)}
    >
      <div className={`pointer-events-none absolute inset-y-0 left-0 z-[1] w-16 bg-gradient-to-r ${fade} to-transparent sm:w-32`} />
      <div className={`pointer-events-none absolute inset-y-0 right-0 z-[1] w-16 bg-gradient-to-l ${fade} to-transparent sm:w-32`} />

      {arrows === "overlay" && (
        <>
          <button type="button" onClick={() => step(-1)} aria-label={arrowLabels[0]} className={`${arrow} left-4 lg:left-8`}>
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label={arrowLabels[1]} className={`${arrow} right-4 lg:right-8`}>
            <ArrowRight className="h-5 w-5" />
          </button>
        </>
      )}

      <div ref={track} className="flex w-max will-change-transform" style={{ gap }}>
        {Array.from({ length: count * 2 }, (_, k) => (
          <Fragment key={k}>{renderItem(k % count, k >= count)}</Fragment>
        ))}
      </div>
    </div>
  );
});
