"use client";

import { useCurrency } from "@/components/ui/CurrencyProvider";
import { formatPriceRange } from "@/lib/utils";

export function PriceRange({ from, to }: { from: number; to: number }) {
  const { currency, rates } = useCurrency();
  return <>{formatPriceRange(from, to, currency, rates)}</>;
}
