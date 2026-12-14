import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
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
  const classes = cn(
    "inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 font-display text-[13px] font-medium tracking-wide transition-colors duration-200 disabled:opacity-50",
    styles[variant],
    className,
  );
  if (href) {
    return external ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
      </a>
    ) : (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
