"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Builds an SVG path string for a rectangle with G3-continuous (superellipse, n=4) corners.
 * For n > 3, curvature and its rate of change both reach zero at the straight-edge join.
 */
export function buildG3RectPath(width: number, height: number, radius: number): string {
  const a = Math.min(radius, width / 2, height / 2);
  if (a <= 0 || width <= 0 || height <= 0) return "";
  const n = 4;
  const exp = 2 / n;
  const steps = 12;
  const corner = (cx: number, cy: number, sx: number, sy: number, reverse: boolean) => {
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const idx = reverse ? steps - i : i;
      const t = (idx / steps) * (Math.PI / 2);
      const x = cx + sx * a * Math.pow(Math.cos(t), exp);
      const y = cy + sy * a * Math.pow(Math.sin(t), exp);
      pts.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    return pts;
  };
  const tr = corner(width - a, a, 1, -1, true);
  const br = corner(width - a, height - a, 1, 1, false);
  const bl = corner(a, height - a, -1, 1, true);
  const tl = corner(a, a, -1, -1, false);
  return `M ${tr.join(" L ")} L ${br.join(" L ")} L ${bl.join(" L ")} L ${tl.join(" L ")} Z`;
}

/**
 * Tracks an element's size via ResizeObserver and returns a pixel-accurate CSS `clip-path: path(...)`
 * with G3-continuous corners.
 */
export function useG3ClipPath(ref: RefObject<HTMLElement | null>, radius: number, enabled = true): string | undefined {
  const [clipPath, setClipPath] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!enabled) {
      setClipPath(undefined);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const update = () => {
      // offsetWidth/offsetHeight give the local pre-transform box, matching CSS clip-path coordinates
      // even when the element is mounted with an initial scale transform (e.g. framer-motion modals).
      const width = el.offsetWidth;
      const height = el.offsetHeight;
      const d = buildG3RectPath(width, height, radius);
      setClipPath(d ? `path('${d}')` : undefined);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, radius, enabled]);

  return clipPath;
}
