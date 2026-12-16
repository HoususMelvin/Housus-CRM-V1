"use client";

import Image, { type StaticImageData } from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import logoV2Cream from "@/assets/logo-v2-cream.svg";
import avalandLogo from "@/assets/partner-logos/avaland.png";
import brdbLogo from "@/assets/partner-logos/brdb.jpg";
import daroLogo from "@/assets/partner-logos/daro.png";
import paramountLogo from "@/assets/partner-logos/paramount.png";
import pavilionLogo from "@/assets/partner-logos/pavilion-kl.png";
import sereneImpianLogo from "@/assets/partner-logos/serene-impian.png";
import ytlLogo from "@/assets/partner-logos/ytl.png";
import { Reveal } from "@/components/ui/Reveal";

// "Who is Housus" ([37:33]).
// Partners conveyor belt sits under it (11 Nov meeting: "Partners in a carousel within the Who We Are section").
// Real partner logos (Melvin, 2 Dec), files in assets/partner-logos/.
// dark: the logo file is white, so it is shown in black on the white belt.
// tall: the logo is nearly square with small text, so it is shown taller to look the same size as the wide logos.
const partners: { name: string; logo: StaticImageData; dark?: boolean; tall?: boolean }[] = [
  { name: "Daro International", logo: daroLogo, tall: true },
  { name: "Avaland", logo: avalandLogo, dark: true },
  { name: "Paramount Property", logo: paramountLogo },
  { name: "Pavilion", logo: pavilionLogo },
  { name: "YTL", logo: ytlLogo },
  { name: "BRDB", logo: brdbLogo },
  { name: "Serene Impian", logo: sereneImpianLogo, tall: true },
];

// Stats from the 11 Nov meeting ("30+ agents, over 500M GDV, 5-star Google rating").
const stats = [
  { value: 30, decimals: 0, suffix: "+", label: "Active Agents" },
  { value: 500, decimals: 0, prefix: "RM ", suffix: "M+", label: "Gross Development Value Sold" },
  { value: 5, decimals: 1, isRating: true, label: "Rating on Google Reviews" },
];

// Odometer-style number: each digit is a column of 0-9 twice over that rolls up to its digit when the figure scrolls
// into view. Columns further right start a little later.
function RollingNumber({ value, decimals }: { value: number; decimals: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const text = value.toFixed(decimals);
  return (
    <span ref={ref} className="inline-flex items-start tabular-nums" aria-label={text}>
      {text.split("").map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={i} aria-hidden className="relative inline-block h-[1.2em] overflow-hidden leading-[1.2em]">
            <motion.span
              className="flex flex-col"
              initial={{ y: "0em" }}
              animate={{ y: inView || reduce ? `-${(10 + Number(ch)) * 1.2}em` : "0em" }}
              transition={reduce ? { duration: 0 } : { duration: 1.8, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              {[...DIGITS, ...DIGITS].map((d, n) => (
                <span key={n} className="block h-[1.2em] leading-[1.2em]">{d}</span>
              ))}
            </motion.span>
          </span>
        ) : (
          <span key={i} aria-hidden className="leading-[1.2em]">{ch}</span>
        ),
      )}
    </span>
  );
}
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// The figures in one row, rolling up like an odometer on scroll. Used in Housus in numbers (/careers).
// One figure: optional "RM" in small caps, the rolling number, its suffix, and a star for the Google rating.
function FigureValue({ s, dark = false }: { s: (typeof stats)[number]; dark?: boolean }) {
  return (
    <dd className={`order-1 flex h-[1.2em] items-center whitespace-nowrap font-serif text-[clamp(34px,9vw,56px)] leading-[1.2em] sm:text-[clamp(30px,4.8vw,50px)] lg:text-[clamp(40px,3vw,64px)] ${dark ? "text-white" : "text-ink"}`}>
      {s.prefix && <span className={`mr-1.5 self-start mt-[0.55em] text-[0.32em] leading-none tracking-[0.12em] ${dark ? "text-taupe" : "text-accent"}`}>{s.prefix.trim()}</span>}
      <RollingNumber value={s.value} decimals={s.decimals} />
      {s.suffix && <span className="leading-[1.2em]">{s.suffix}</span>}
      {s.isRating && (
        <svg viewBox="0 0 20 20" className={`ml-2 h-[0.6em] w-[0.6em] ${dark ? "fill-taupe" : "fill-accent"}`} aria-hidden>
          <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8L10 1.6z" />
        </svg>
      )}
    </dd>
  );
}

// The three figures in a full-width 3-column row with hairlines between them. Used in Who is Housus on the homepage.
export function StatsGrid() {
  return (
    <dl className="grid grid-cols-1 divide-y divide-ink/15 border-t border-ink/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={`flex flex-col justify-start py-6 sm:py-8 ${i === 0 ? "sm:pr-8" : i === 1 ? "sm:px-8" : "sm:pl-8"}`}
        >
          <FigureValue s={s} />
          <dt className="order-2 mt-2 text-[15px] text-ink/70">{s.label}</dt>
        </div>
      ))}
    </dl>
  );
}

// The three figures as a row of cards, each with a small icon above the figure. Used on /about (Novalux "Our story" figures).
const STAT_ICONS = [
  "M16 20v-1a4 4 0 0 0-8 0v1 M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M21 20v-1a3 3 0 0 0-3-3 M18 8a2.5 2.5 0 0 1 0 5 M3 20v-1a3 3 0 0 1 3-3 M6 8a2.5 2.5 0 0 0 0 5",
  "M4 21V8l5-3v16 M9 21V3l6 3v15 M15 21V9l5 2v10 M3 21h18",
  "M12 3l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.3 6.8 19l1-5.8L3.6 9.1l5.8-.8L12 3z",
];
export function StatsCards() {
  return (
    <dl className="mt-12 grid gap-4 sm:grid-cols-3">
      {stats.map((s, i) => (
        <div key={s.label} className="flex flex-col rounded-lg bg-paper p-6 lg:p-8">
          <svg viewBox="0 0 24 24" className="order-0 mb-8 h-6 w-6 text-accent" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={STAT_ICONS[i]} />
          </svg>
          <FigureValue s={s} />
          <dt className="order-2 mt-2 text-[15px] text-ink/70">{s.label}</dt>
        </div>
      ))}
    </dl>
  );
}

export function Figures({ dark = false }: { dark?: boolean }) {
  return (
    <dl className="mt-12 flex flex-col gap-10 sm:flex-row sm:justify-between sm:gap-8">
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col">
          <FigureValue s={s} dark={dark} />
          <dt className={`order-2 mt-2 text-[15px] ${dark ? "text-white/70" : "text-ink/70"}`}>{s.label}</dt>
        </div>
      ))}
    </dl>
  );
}

export function StatementSection() {
  return (
    <section id="about" className="section overflow-hidden bg-surface">
      {/* 1. About (was "Who is Housus") */}
      <div className="container-site grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal variant="clip" className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#2E0F10]">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/40" />
          <Image
            src={logoV2Cream}
            alt="Housus Real Estate logo"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-contain p-10"
          />
        </Reveal>
        <Reveal delay={0.15}>
          <p className="eyebrow">About</p>
          <h2 className="mt-3 text-3xl leading-tight lg:text-[44px]">
            About Housus
          </h2>
          <div className="mt-5 space-y-4 text-lg text-muted">
            <p>
              Housus is a tech-enabled agency for Kuala Lumpur&apos;s prime homes. It was founded by professionals from
              banking, technology and corporate backgrounds. We bring the rigour of those industries to property:
              data-backed advice, clear numbers and fast replies.
            </p>
            <p>
              We represent selected new launches and resale homes across KLCC, Mont Kiara, Bangsar and Damansara
              Heights, for buyers in Malaysia and from Taiwan, Singapore and Hong Kong.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// Partners: partner logos drifting slowly between hairlines - white background, 4x height. Used on the homepage and on /careers.
export function PartnersBelt({ className = "" }: { className?: string }) {
  return (
      <div className={`w-full border-y border-ink/10 bg-surface py-20 lg:py-28 ${className}`}>
        <p className="eyebrow container-site text-center">Trusted by Kuala Lumpur&apos;s leading developers</p>
        <div className="partner-belt-window mt-8 overflow-hidden py-10 lg:py-12">
          <div className="partner-belt flex w-max items-center">
            {[0, 1, 2, 3].map((copy) => (
              <ul key={copy} aria-hidden={copy > 0} className="flex shrink-0 items-center">
                {partners.map((p) => (
                  <li key={p.name} className="flex shrink-0 items-center pl-10 lg:pl-16">
                    <Image
                      src={p.logo}
                      alt={copy === 0 ? p.name : ""}
                      sizes="240px"
                      className={`w-auto max-w-[200px] object-contain opacity-70 transition-opacity duration-200 hover:opacity-100 lg:max-w-[240px] ${p.tall ? "h-14 lg:h-20" : "h-12 lg:h-16"} ${p.dark ? "brightness-0" : ""}`}
                    />
                    <span className="ml-10 h-1 w-1 rounded-full bg-accent/60 lg:ml-16" aria-hidden />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
  );
}

// Housus in numbers, now only on /careers (3 Dec: its text and figures moved into Who is Housus on the homepage): eyebrow in a narrow left column; heading, text and the figures in the wide right column.
// The figures roll up like an odometer on scroll. /careers passes dark, its own heading and a photo slideshow for the left column.
export function HoususNumbers({
  className = "",
  dark = false,
  title = "Kuala Lumpur's finest homes, sold by people who know the city",
  visual,
}: { className?: string; dark?: boolean; title?: string; visual?: ReactNode }) {
  return (
    <div className={`container-site grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-20 ${className}`}>
      <div>
        <p className={`eyebrow ${dark ? "text-white/60" : ""}`}>Housus in numbers</p>
        {visual && (
          <Reveal variant="clip" delay={0.1} className="relative mt-8 aspect-[4/5] overflow-hidden rounded-lg">
            {visual}
          </Reveal>
        )}
      </div>

      <Reveal delay={0.15}>
        <h2 className="text-3xl leading-tight lg:text-[44px]">{title}</h2>
        <div className={`mt-5 space-y-4 text-lg ${dark ? "text-white/70" : "text-muted"}`}>
          <p>
            Housus is a tech-enabled agency for Kuala Lumpur&apos;s prime homes. It was founded by professionals from
            banking, technology and corporate backgrounds. We bring the rigour of those industries to property:
            data-backed advice, clear numbers and fast replies.
          </p>
          <p>
            We represent selected new launches and resale homes across KLCC, Mont Kiara, Bangsar and Damansara Heights,
            for buyers in Malaysia and from Taiwan, Singapore and Hong Kong.
          </p>
        </div>

        <Figures dark={dark} />
      </Reveal>
    </div>
  );
}

// Photos that fade from one to the next every 4 seconds, with dots to jump to a photo. Used by HeroSection and Housus in numbers.
// Windows to current ± 1 slides so all hero/slideshow photos aren't downloaded upfront.
export function PhotoSlideshow({
  photos,
  sizes,
  position = "",
  dotsAt = "bottom-5",
  priorityFirst = false,
}: {
  photos: (StaticImageData | string)[];
  sizes: string;
  position?: string;
  dotsAt?: string;
  priorityFirst?: boolean;
}) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || photos.length <= 1) return;
    const t = setInterval(() => setI((n) => (n + 1) % photos.length), 4000);
    return () => clearInterval(t);
  }, [reduce, photos.length, i]);

  const len = photos.length;
  const visible = len <= 3
    ? photos.map((_, n) => n)
    : Array.from(new Set([(i - 1 + len) % len, i, (i + 1) % len]));

  return (
    <div className="absolute inset-0">
      {visible.map((n) => {
        const src = photos[n];
        return (
          <Image
            key={typeof src === "string" ? `${n}-${src}` : `${n}-${src.src}`}
            src={src}
            alt=""
            fill
            priority={priorityFirst && n === 0}
            sizes={sizes}
            placeholder={typeof src === "string" ? undefined : "blur"}
            className={`object-cover ${position} transition-opacity duration-1000 ${n === i ? "opacity-100" : "opacity-0"}`}
          />
        );
      })}
      <div className={`absolute inset-x-0 ${dotsAt} z-[2] flex justify-center gap-2`}>
        {photos.map((src, n) => (
          <button
            key={typeof src === "string" ? `${n}-${src}` : `${n}-${src.src}`}
            type="button"
            aria-label={`Show photo ${n + 1}`}
            onClick={() => setI(n)}
            className={`h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-surface" : "w-1.5 bg-surface/50"}`}
          />
        ))}
      </div>
    </div>
  );
}
