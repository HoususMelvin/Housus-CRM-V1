"use client";

import { ChevronDown } from "lucide-react";
import { useCurrency } from "@/components/ui/CurrencyProvider";
import { CURRENCIES, cn, type CurrencyCode } from "@/lib/utils";

export function CurrencySelect({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <div className="relative inline-flex items-center">
      <select
        aria-label="Currency"
        value={currency}
        onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
        style={{
          WebkitAppearance: "none",
          MozAppearance: "none",
          appearance: "none",
          backgroundImage: "none",
        }}
        className={cn(
          "cursor-pointer appearance-none rounded-md border py-1 pl-2.5 pr-7 text-xs font-medium tracking-wide outline-none transition-colors",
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
      <ChevronDown
        aria-hidden
        className={cn(
          "pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2",
          tone === "dark" ? "text-[#E8DED2]/80" : "text-ink/70",
        )}
      />
    </div>
  );
}
