import type { Metadata } from "next";
import { getPublicProperties } from "@/lib/public-data";
import { Section } from "@/components/layout/Section";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { LaunchCard } from "@/components/properties/LaunchCard";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "New launches | Housus Real Estate",
  description: "The newest developments in Kuala Lumpur, marketed by Housus Real Estate.",
  alternates: { canonical: "/new-launches" },
};

export default async function NewLaunchesPage() {
  const properties = await getPublicProperties();
  const launches = properties.filter((p) => p.type === "new-launch");
  return (
    <Section className="pt-28 lg:pt-36">
      <Reveal className="mb-10">
        <p className="eyebrow">New launches</p>
        <h1 className="mt-2.5 text-3xl leading-tight text-ink lg:text-[44px] 2xl:text-[52px]">
          The newest developments in Kuala Lumpur
        </h1>
      </Reveal>
      <RevealGroup className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {launches.map((p) => (
          <RevealItem key={p.slug}>
            <LaunchCard property={p} widths={{ desktop: 31, tablet: 47, phone: 92 }} aspect={1.02} />
          </RevealItem>
        ))}
      </RevealGroup>
    </Section>
  );
}
