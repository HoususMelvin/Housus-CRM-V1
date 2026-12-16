import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "KL Property Market Insights & Guides | Housus Real Estate",
  description:
    "Data-backed market insights, area guides and buyer advice for Kuala Lumpur luxury real estate, new launches and investment properties.",
  alternates: { canonical: "/market-insights" },
  robots: { index: false, follow: true },
};

export default function MarketInsightsPage() {
  return (
    <>
      <PageHeader eyebrow="Market insights" title="Kuala Lumpur property, explained" text="Articles and market reports are coming soon." />
      <div className="h-16" aria-hidden />
    </>
  );
}
