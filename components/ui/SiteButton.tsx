"use client";

import Link from "next/link";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { useG3ClipPath } from "@/lib/g3";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";

const styles: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-dark",
  secondary: "border border-ink/20 bg-surface text-ink hover:border-ink",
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
  const isPill = Boolean(className?.includes("rounded-full"));
  const clipPath = useG3ClipPath(ref, 10, !isPill);

  const classes = cn(
    "inline-flex h-11 items-center justify-center gap-2 px-5 font-display text-[13px] font-medium tracking-wide transition-colors duration-200 disabled:opacity-50",
    !isPill && !clipPath && "rounded-md",
    styles[variant],
    className,
  );
  const style = !isPill && clipPath ? { clipPath } : undefined;

  if (href) {
    return external ? (
      <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" style={style} className={classes}>
        {children}
      </a>
    ) : (
      <Link ref={ref} href={href} style={style} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button ref={ref} style={style} className={classes} {...rest}>
      {children}
    </button>
  );
}
