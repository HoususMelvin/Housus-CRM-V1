import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PropertyExplorer } from "@/components/properties/PropertyExplorer";
import { parseFilters } from "@/data/properties";
import { getPublicProperties } from "@/lib/public-data";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Luxury Homes for Sale in Kuala Lumpur | Housus Real Estate",
  description:
    "Browse luxury condos, bungalows and new launches in Kuala Lumpur. Filter by price, bedrooms and area in Bukit Bintang, Damansara Heights and U-Thant.",
  alternates: { canonical: "/properties" },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PropertiesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  // The old "New launches" link (/properties?type=new-launch) now lives at /new-launches.
  if (sp.type === "new-launch") redirect("/new-launches");
  const properties = await getPublicProperties();
  return (
    <>
      {/* Custom page, no PageHeader banner (Aariz, 2 Dec). The navigation bar is black here from the start; the filter row's own top padding keeps it clear of the bar. */}
      {/* key resets the explorer when the URL filters change (e.g. a new search from the homepage). */}
      <PropertyExplorer key={JSON.stringify(filters)} initialFilters={filters} properties={properties} />
    </>
  );
}
