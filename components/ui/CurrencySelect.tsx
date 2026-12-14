"use client";

import { useCurrency } from "@/components/ui/CurrencyProvider";
import { CURRENCIES, cn, type CurrencyCode } from "@/lib/utils";

export function CurrencySelect({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <select
      aria-label="Currency"
      value={currency}
      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
      className={cn(
        "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium tracking-wide outline-none transition-colors",
        tone === "dark"
          ? "border-[#E8DED2]/25 bg-transparent text-[#E8DED2] hover:border-[#E8DED2]/60 focus:border-[#E8DED2] [&>option]:bg-[#2E0F10] [&>option]:text-[#E8DED2]"
          : "border-line bg-surface text-ink hover:border-ink/40 focus:border-ink",
        className,
      )}
    >
      {CURRENCIES.map((c) => (
        <option key={c} value={c}>
          {c}
        </option>
      ))}
    </select>
  );
}
