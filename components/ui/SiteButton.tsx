"use client";

import Link from "next/link";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { useG3ClipPath } from "@/lib/g3";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";

const styles: Record<Variant, string> = {
  primary: "bg-accent text-paper hover:bg-accent-dark",
  secondary: "relative bg-ink/20 text-ink hover:bg-ink",
  ghost: "text-ink hover:bg-ink/5",
};

type Props = {
  variant?: Variant;
  href?: string;
  external?: boolean;
  className?: string;
  children: ReactNode;
} & Omit<ComponentProps<"button">, "className" | "children">;

export function Button({ variant = "primary", href, external, className, children, ...rest }: Props) {
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const isPill = Boolean(className?.includes("rounded-full"));
  const clipPath = useG3ClipPath(ref, 10, !isPill);
  const isG3Secondary = variant === "secondary" && !isPill;
  const innerClipPath = useG3ClipPath(innerRef, 9, isG3Secondary);

  const classes = cn(
    "inline-flex h-11 items-center justify-center gap-2 px-5 font-display text-[13px] font-medium tracking-wide transition-colors duration-200 disabled:opacity-50",
    !isPill && !clipPath && "rounded-md",
    isG3Secondary ? styles.secondary : variant === "secondary" ? "border border-ink/20 bg-surface text-ink hover:border-ink" : styles[variant],
    className,
  );
  const style = !isPill && clipPath ? { clipPath } : undefined;
  const content = isG3Secondary ? (
    <>
      <span
        ref={innerRef}
        aria-hidden
        style={innerClipPath ? { clipPath: innerClipPath } : undefined}
        className={cn(
          "pointer-events-none absolute inset-px bg-surface",
          !innerClipPath && "rounded-[5px]",
        )}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </>
  ) : (
    children
  );

  if (href) {
    return external ? (
      <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" style={style} className={classes}>
        {content}
      </a>
    ) : (
      <Link ref={ref} href={href} style={style} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <button ref={ref} style={style} className={classes} {...rest}>
      {content}
    </button>
  );
}
