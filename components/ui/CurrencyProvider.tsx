"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CURRENCIES, DEFAULT_RATES, type CurrencyCode } from "@/lib/utils";

const STORAGE_KEY = "housus-currency";

type CurrencyContextValue = {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  rates: Record<CurrencyCode, number>;
};

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "MYR",
  setCurrency: () => {},
  rates: DEFAULT_RATES,
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("MYR");
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(DEFAULT_RATES);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as CurrencyCode | null;
      if (saved && CURRENCIES.includes(saved)) setCurrencyState(saved);
    } catch {}

    let cancelled = false;
    fetch("https://open.er-api.com/v6/latest/MYR")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const r = data?.rates;
        if (cancelled || !r) return;
        setRates({
          MYR: 1,
          USD: typeof r.USD === "number" ? r.USD : DEFAULT_RATES.USD,
          SGD: typeof r.SGD === "number" ? r.SGD : DEFAULT_RATES.SGD,
          RMB: typeof r.CNY === "number" ? r.CNY : DEFAULT_RATES.RMB,
          TWD: typeof r.TWD === "number" ? r.TWD : DEFAULT_RATES.TWD,
          GBP: typeof r.GBP === "number" ? r.GBP : DEFAULT_RATES.GBP,
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const setCurrency = (c: CurrencyCode) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(STORAGE_KEY, c);
    } catch {}
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, rates }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
