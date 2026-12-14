import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = { title: "Market insights | Housus Real Estate" };

export default function MarketInsightsPage() {
  return (
    <>
      <PageHeader eyebrow="Market insights" title="Kuala Lumpur property, explained" text="Articles and market reports are coming soon." />
      <div className="h-16" aria-hidden />
    </>
  );
}
