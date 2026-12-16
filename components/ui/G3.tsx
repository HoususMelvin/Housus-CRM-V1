"use client";

import { useRef, type ReactNode } from "react";
import { useG3ClipPath } from "@/lib/g3";
import { cn } from "@/lib/utils";

/**
 * Clips its children to a pixel-accurate G3-continuous (squircle) rectangle.
 * Falls back to `fallbackClassName` before hydration.
 */
export function G3Clip({
  radius = 14,
  className,
  fallbackClassName = "rounded-lg",
  children,
}: {
  radius?: number;
  className?: string;
  fallbackClassName?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const clipPath = useG3ClipPath(ref, radius);

  return (
    <div
      ref={ref}
      style={clipPath ? { clipPath } : undefined}
      className={cn(className, clipPath ? undefined : fallbackClassName)}
    >
      {children}
    </div>
  );
}

/**
 * Renders a 1px G3-curved border around an opaque surface.
 */
export function G3Border({
  radius = 16,
  className,
  innerClassName,
  fallbackClassName = "rounded-2xl",
  children,
}: {
  radius?: number;
  className?: string;
  innerClassName?: string;
  fallbackClassName?: string;
  children: ReactNode;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const outerClip = useG3ClipPath(outerRef, radius);
  const innerClip = useG3ClipPath(innerRef, Math.max(2, radius - 1));

  return (
    <div
      ref={outerRef}
      style={outerClip ? { clipPath: outerClip } : undefined}
      className={cn("bg-line p-px", className, outerClip ? undefined : fallbackClassName)}
    >
      <div
        ref={innerRef}
        style={innerClip ? { clipPath: innerClip } : undefined}
        className={cn("h-full w-full", innerClassName, innerClip ? undefined : fallbackClassName)}
      >
        {children}
      </div>
    </div>
  );
}
