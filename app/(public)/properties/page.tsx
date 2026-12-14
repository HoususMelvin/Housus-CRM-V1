import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PropertyExplorer } from "@/components/properties/PropertyExplorer";
import { parseFilters } from "@/data/properties";

export const metadata: Metadata = { title: "Properties | Housus Real Estate" };

type Props = { searchParams: Record<string, string | string[] | undefined> };

export default async function PropertiesPage({ searchParams }: Props) {
  const filters = parseFilters(searchParams);
  // The old "New launches" link (/properties?type=new-launch) now lives at /new-launches.
  if (searchParams.type === "new-launch") redirect("/new-launches");
  return (
    <>
      {/* Custom page, no PageHeader banner (Aariz, 2 Dec). The navigation bar is black here from the start; the filter row's own top padding keeps it clear of the bar. */}
      {/* key resets the explorer when the URL filters change (e.g. a new search from the homepage). */}
      <PropertyExplorer key={JSON.stringify(filters)} initialFilters={filters} />
    </>
  );
}
