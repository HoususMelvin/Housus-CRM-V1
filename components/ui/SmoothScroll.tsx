"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Weighted, luxury-paced smooth scrolling (Lenis) for the public site.
 * Tames aggressive mouse-wheel flicks with gentle inertia while leaving
 * modals/drawers and reduced-motion users untouched.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.075,
      wheelMultiplier: 0.72,
      touchMultiplier: 1,
      smoothWheel: true,
      prevent: (node) => {
        if (node.closest("[data-lenis-prevent], [role='dialog']")) return true;
        return false;
      },
      virtualScroll: ({ event }) => {
        if ("metaKey" in event && (event.metaKey || event.ctrlKey)) return false;
        return true;
      },
    });

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return null;
}
