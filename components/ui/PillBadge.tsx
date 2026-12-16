import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PillBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-surface/95 px-3 py-1 text-xs font-medium text-ink shadow-sm",
        className,
      )}
    >
      {children}
    </span>
  );
}
