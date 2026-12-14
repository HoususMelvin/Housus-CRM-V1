import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Whether listing cards show prices. Pending client decision (action item A17).
export const SHOW_PRICES = true;

// PLACEHOLDER: replace with the agency's real WhatsApp number (country code, no "+").
export const WHATSAPP_NUMBER = "60000000000";

export function whatsappLink(message: string, phone = WHATSAPP_NUMBER) {
  const number = phone.replace(/\D/g, "").replace(/^0/, "60");
  return `https://wa.me/${number || WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const CURRENCIES = ["MYR", "USD", "SGD", "RMB", "TWD", "GBP"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  MYR: "RM",
  USD: "US$",
  SGD: "S$",
  RMB: "¥",
  TWD: "NT$",
  GBP: "£",
};

export const DEFAULT_RATES: Record<CurrencyCode, number> = {
  MYR: 1,
  USD: 0.225,
  SGD: 0.30,
  RMB: 1.63,
  TWD: 7.3,
  GBP: 0.177,
};

export function formatPrice(
  rm: number,
  currency: CurrencyCode = "MYR",
  rates: Record<CurrencyCode, number> = DEFAULT_RATES,
) {
  const amount = rm * (rates[currency] ?? 1);
  const sym = CURRENCY_SYMBOLS[currency];
  if (amount >= 1_000_000) {
    const millions = Number((amount / 1_000_000).toFixed(1));
    return `${sym} ${millions}M`;
  }
  return `${sym} ${Math.round(amount / 1000).toLocaleString("en-US")}K`;
}

export function formatPriceRange(
  from: number,
  to: number,
  currency: CurrencyCode = "MYR",
  rates: Record<CurrencyCode, number> = DEFAULT_RATES,
) {
  if (!SHOW_PRICES || !from) return "Price on request"; // 0 = no price in the developer's files yet
  if (from === to) return formatPrice(from, currency, rates);
  return `${formatPrice(from, currency, rates)} – ${formatPrice(to, currency, rates)}`;
}

export function formatSizeRange(from: number, to: number) {
  return `${from.toLocaleString("en-MY")} – ${to.toLocaleString("en-MY")} sq ft`;
}

export function formatPropertyTitle(name: string, area: string) {
  return name.toLowerCase().includes(area.toLowerCase()) ? name : `${name}, ${area}`;
}

// PLACEHOLDER agency details: replace with the registered details before launch.
export const AGENCY = {
  name: "Housus Real Estate",
  legalName: "Housus Holdings",
  registration: "1692456-U",
  address: "43-2, Jln Telawi 3, Bangsar, 59100 Kuala Lumpur",
  phoneDisplay: "+603 7770 8861",
  phoneHref: "tel:+60377708861",
};
