"use client";

import { motion, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { useRef, type ReactNode } from "react";

// Scroll animations. Kept short and subtle (brief §1.3): fades of ~0.7s that play once, never block content,
// and switch off for visitors who set "reduce motion" on their device.

const EASE = [0.22, 1, 0.36, 1] as const; // soft ease-out
const VIEWPORT = { once: true, amount: "some", margin: "0px 0px -40px 0px" } as const;

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** "fade-up": fade in while rising. "clip": image opens from the centre like a window. */
  variant?: "fade-up" | "clip";
  y?: number;
};

export function Reveal({ children, className, delay = 0, variant = "fade-up", y = 28 }: RevealProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;

  const hidden =
    variant === "clip"
      ? { clipPath: "inset(10% 10% 10% 10% round 12px)", opacity: 0.4, scale: 1.04 }
      : { opacity: 0, y };
  const shown =
    variant === "clip"
      ? { clipPath: "inset(0% 0% 0% 0% round 8px)", opacity: 1, scale: 1 }
      : { opacity: 1, y: 0 };

  return (
    <motion.div
      className={className}
      initial={hidden}
      whileInView={shown}
      viewport={VIEWPORT}
      transition={{ duration: variant === "clip" ? 1.1 : 0.75, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

const group: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.09 } } };
const item: Variants = {
  hidden: { opacity: 0, y: 28 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

/** Wrap a grid; its RevealItem children fade up one after another. */
export function RevealGroup({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} variants={group} initial="hidden" whileInView="shown" viewport={VIEWPORT}>
      {children}
    </motion.div>
  );
}

export function RevealItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={item}>
      {children}
    </motion.div>
  );
}

/** Background layer that moves slower than the page as you scroll (gentle depth, no scroll-jacking). */
export function Parallax({ children, className, distance = 140 }: { children: ReactNode; className?: string; distance?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : distance]);
  return (
    <div ref={ref} className={className}>
      <motion.div
        className="absolute inset-0"
        style={{ y }}
        initial={reduce ? false : { scale: 1.12 }}
        animate={{ scale: 1.05 }}
        transition={{ duration: 2.4, ease: EASE }}
      >
        {children}
      </motion.div>
    </div>
  );
}

// Page-load entrance for a full-screen hero photo (used on /properties/{slug}). Plays once when the page
// loads, about 1.5 s: the photo fades in from black while slowly pulling forward, then the title rises in.
// Skipped for visitors who prefer reduced motion.

/** Wrap the hero photo(s): fades in from black and pulls forward. Needs a positioned parent. */
export function HeroEntrancePhoto({ children, className = "absolute inset-0" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, scale: 1.1 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1.5, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Wrap the hero title: rises in half a second after the photo starts. */
export function HeroEntranceText({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
