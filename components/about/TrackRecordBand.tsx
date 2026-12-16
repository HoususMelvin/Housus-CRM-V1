"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import houseV2Cream from "@/assets/house-v2-cream.svg";

interface Metric {
  prefix?: string;
  target: number;
  decimals: number;
  suffix?: string;
  isRating?: boolean;
  label: string;
}

const METRICS: Metric[] = [
  {
    target: 30,
    decimals: 0,
    suffix: "+",
    label: "Active Agents",
  },
  {
    prefix: "RM",
    target: 500,
    decimals: 0,
    suffix: "M+",
    label: "Gross Development Value Sold",
  },
  {
    target: 5.0,
    decimals: 1,
    isRating: true,
    label: "Rating on Google Reviews",
  },
];

function CountUp({ target, decimals }: { target: number; decimals: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(target.toFixed(decimals));

  useEffect(() => {
    if (!inView || reduce) {
      setDisplay(target.toFixed(decimals));
      return;
    }

    const duration = 1200;
    const start = performance.now();
    let raf = 0;

    function tick(now: number) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay((target * eased).toFixed(decimals));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, target, decimals]);

  return <span ref={ref}>{display}</span>;
}

export function TrackRecordBand() {
  return (
    <section className="border-y border-[#E8DED2]/15 bg-[#2E0F10] text-[#E8DED2]">
      <div className="container-site py-16 sm:py-20">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#E8DED2]/15 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-taupe">Track Record</p>
            <h2 className="mt-3 text-3xl leading-tight text-[#E8DED2] lg:text-[44px]">
              Performance across Kuala Lumpur
            </h2>
          </div>
          <Image
            src={houseV2Cream}
            alt=""
            aria-hidden="true"
            className="hidden h-10 w-8 object-contain opacity-75 sm:block"
          />
        </div>

        <dl className="grid grid-cols-1 divide-y divide-[#E8DED2]/15 tabular-nums sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {METRICS.map((m, i) => (
            <div
              key={m.label}
              className={`flex flex-col justify-start py-6 sm:py-8 ${
                i === 0 ? "sm:pr-8" : i === 1 ? "sm:px-8" : "sm:pl-8"
              }`}
            >
              <dd className="flex h-[1.2em] items-center whitespace-nowrap font-serif text-[clamp(34px,9vw,56px)] leading-[1.2em] text-[#E8DED2] sm:text-[clamp(30px,4.8vw,50px)] lg:text-[clamp(40px,3vw,64px)]">
                {m.prefix && (
                  <span className="mr-1.5 mt-[0.55em] self-start text-[0.32em] leading-none tracking-[0.12em] text-taupe">
                    {m.prefix}
                  </span>
                )}
                <CountUp target={m.target} decimals={m.decimals} />
                {m.suffix && <span className="leading-[1.2em]">{m.suffix}</span>}
                {m.isRating && (
                  <svg viewBox="0 0 20 20" className="ml-2 h-[0.6em] w-[0.6em] fill-taupe" aria-hidden>
                    <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8L10 1.6z" />
                  </svg>
                )}
              </dd>
              <dt className="mt-2 text-[15px] text-[#E8DED2]/75">{m.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
