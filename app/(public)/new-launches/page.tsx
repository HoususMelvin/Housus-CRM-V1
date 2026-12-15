import type { Metadata } from "next";
import { getPublicProperties } from "@/lib/public-data";
import { PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { LaunchCard } from "@/components/properties/LaunchCard";
import heroImage from "@assets/taman-desa-new-residence-1.png";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "New launches | Housus Real Estate",
  description: "The newest developments in Kuala Lumpur, marketed by Housus Real Estate.",
};

export default async function NewLaunchesPage() {
  const properties = await getPublicProperties();
  const launches = properties.filter((p) => p.type === "new-launch");
  return (
    <>
      <PageHeader eyebrow="New launches" title="The newest developments in Kuala Lumpur" image={heroImage} tall shade={false} />
      <Section>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {launches.map((p) => (
            <LaunchCard key={p.slug} property={p} widths={{ desktop: 31, tablet: 47, phone: 92 }} aspect={1.02} />
          ))}
        </div>
      </Section>
    </>
  );
}
