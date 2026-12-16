"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/SiteButton";
import { cn } from "@/lib/utils";
import logoCream from "@/assets/logo-cream-transparent.png";
import houseV2Cream from "@/assets/house-v2-cream.svg";

const links = [
  { href: "/", label: "Home" },
  { href: "/properties", label: "Properties" },
  { href: "/new-launches", label: "New launches" },
  { href: "/about", label: "About" },
  { href: "/agents", label: "Our Team" },
  { href: "/careers", label: "Careers" },
];

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-baseline gap-1.5", className)} aria-label="Housus Real Estate, home">
      <span className="text-xl font-bold tracking-[0.2em]">HOUSUS</span>
      <span className="text-[11px] uppercase tracking-[0.18em] opacity-60">Real Estate</span>
    </Link>
  );
}

// Shows one rectangle of the square logo file (x, y, w, h in the file's pixels, 1034x1040) at the given height, without cutting a new file.
function LogoPart({ x, y, w, h, height }: { x: number; y: number; w: number; h: number; height: number }) {
  const k = height / h;
  return (
    <span
      aria-hidden
      className="block shrink-0 bg-no-repeat"
      style={{
        width: w * k,
        height,
        backgroundImage: `url(${logoCream.src})`,
        backgroundSize: `${1034 * k}px ${1040 * k}px`,
        backgroundPosition: `${-x * k}px ${-y * k}px`,
      }}
    />
  );
}

// Navbar logo (Aariz's mock-up, 4 Dec): the house drawing, with HOUSUS / REAL ESTATE beside it, both taken from logo-cream-transparent.png (see-through background).
function NavLogo() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="Housus Real Estate, home">
      <Image src={houseV2Cream} alt="" aria-hidden width={35} height={44} className="h-11 w-auto shrink-0" />
      {/* HOUSUS and REAL ESTATE cut separately so REAL ESTATE can be larger than in the square logo (Aariz, 4 Dec: it was too small). */}
      <span className="flex flex-col items-center gap-1.5">
        <LogoPart x={156} y={726} w={742} h={108} height={18} />
        <LogoPart x={387} y={893} w={280} h={28} height={7} />
      </span>
    </Link>
  );
}

// Cream pill button with a diagonal top-left to bottom-right silver shine on hover.
function EnquireButton({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Button
      href="/#contact"
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-full bg-[#E8DED2] text-ink transition-all duration-300 hover:bg-[#EFEAE4] hover:shadow-[0_0_18px_rgba(220,226,234,0.35)]",
        className,
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-full -translate-x-1/2 -translate-y-1/2 bg-[linear-gradient(135deg,transparent_40%,rgba(255,255,255,0.45)_47%,rgba(203,213,225,0.9)_50%,rgba(255,255,255,0.45)_53%,transparent_60%)] transition-transform duration-0 ease-out motion-reduce:hidden group-hover:translate-x-1/2 group-hover:translate-y-1/2 group-hover:duration-700"
      />
      <span className="relative z-10">Enquire</span>
    </Button>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  // Hover capsule position. slide = the capsule was already showing, so it glides; otherwise it appears in place.
  const [pill, setPill] = useState({ x: 0, w: 0, show: false, slide: false });
  const showPill = (el: HTMLElement) => setPill((p) => ({ x: el.offsetLeft, w: el.offsetWidth, show: true, slide: p.show }));
  const hidePill = () => setPill((p) => ({ ...p, show: false }));
  const reduce = useReducedMotion();

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 [backdrop-filter:saturate(100%)_blur(0px)]">
        {/* Same Rich Mahogany + translucent black layer + cream (#E8DED2) palette as the footer. */}
        {/* A flat bar across the full width of the screen, square corners, flush with the top (Aariz, 4 Dec, from the mock-up). */}
        <div className="relative bg-[#2E0F10] text-[#E8DED2] shadow-md">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/40" />
          {/* Desktop: full-width bar, logo left, links centred, Enquire right (Aariz, 4 Dec, from the Auro Spaces reference). */}
          <div className="relative flex h-16 items-center justify-between px-5 lg:grid lg:h-[68px] lg:grid-cols-[1fr_auto_1fr] lg:px-10">
            <NavLogo />
            <nav className="hidden lg:contents">
              {/* Hover capsule: one glass pill behind the links. It slides (0.5s) to the link under the mouse and fades out when the mouse leaves.
                  It is a single element that never remounts, so it can't flicker while moving between links. */}
              <div className="relative flex items-center justify-self-center" onMouseLeave={hidePill}>
                <motion.span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-0 rounded-full border border-[#E8DED2]/25 bg-gradient-to-b from-[#E8DED2]/30 via-[#E8DED2]/10 to-[#E8DED2]/20 backdrop-blur-md backdrop-saturate-150 shadow-[inset_0_1px_1px_rgba(232,222,210,0.55),inset_0_-1px_2px_rgba(232,222,210,0.15),0_4px_14px_rgba(0,0,0,0.25)]"
                  initial={false}
                  animate={{ x: pill.x, width: pill.w, opacity: pill.show ? 1 : 0 }}
                  transition={{
                    x: { duration: pill.slide && !reduce ? 0.5 : 0, ease: [0.4, 0, 0.2, 1] },
                    width: { duration: pill.slide && !reduce ? 0.5 : 0, ease: [0.4, 0, 0.2, 1] },
                    opacity: { duration: reduce ? 0 : 0.25 },
                  }}
                />
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onMouseEnter={(e) => showPill(e.currentTarget)}
                    onFocus={(e) => showPill(e.currentTarget)}
                    onBlur={hidePill}
                    className="relative rounded-full px-3.5 py-2 text-[15px] text-[#E8DED2]/80 transition-colors duration-300 hover:text-[#E8DED2]"
                  >
                    <span className="relative z-10">{l.label}</span>
                  </Link>
                ))}
              </div>
              <EnquireButton className="h-10 justify-self-end px-6" />
            </nav>
            <button
              className="flex h-11 w-11 items-center justify-center lg:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
          {open && (
            <nav className="relative flex flex-col border-t border-[#E8DED2]/20 px-5 pb-5 lg:hidden">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="py-3 text-base text-[#E8DED2]/90">
                  {l.label}
                </Link>
              ))}
              <EnquireButton className="mt-2" onClick={() => setOpen(false)} />
            </nav>
          )}
        </div>
      </header>
    </>
  );
}
