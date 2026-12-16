import type { Metadata } from "next";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturedLaunches } from "@/components/home/FeaturedLaunches";
import { PartnersBelt, StatementSection } from "@/components/home/StatementSection";
import { ServicesTabs } from "@/components/home/ServicesTabs";
import { WhoIsHousus } from "@/components/home/WhoIsHousus";
import { Testimonials } from "@/components/home/Testimonials";
import { FAQSection } from "@/components/home/FAQSection";
import { ContactSection } from "@/components/home/ContactSection";
import { PropertyCard } from "@/components/properties/PropertyCard";
import { Button } from "@/components/ui/SiteButton";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";

import { getPublicProperties, getPublicReviews } from "@/lib/public-data";
import { faqs } from "@/data/faqs";
import { AGENCY } from "@/lib/utils";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://housus.co").replace(/\/+$/, "");

export const revalidate = 60;
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [reviews, properties] = await Promise.all([getPublicReviews(), getPublicProperties()]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateAgent",
        "@id": `${SITE_URL}/#organization`,
        name: AGENCY.name,
        legalName: AGENCY.legalName,
        url: SITE_URL,
        logo: `${SITE_URL}/housus-logo-cream.png`,
        image: `${SITE_URL}/og-default.jpg`,
        telephone: AGENCY.phoneDisplay,
        address: {
          "@type": "PostalAddress",
          streetAddress: "43-2, Jln Telawi 3, Bangsar",
          addressLocality: "Kuala Lumpur",
          postalCode: "59100",
          addressRegion: "Wilayah Persekutuan Kuala Lumpur",
          addressCountry: "MY",
        },
        areaServed: {
          "@type": "City",
          name: "Kuala Lumpur",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: AGENCY.name,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HeroSection properties={properties} />

      {/* Featured properties: rounded top edge overlaps the hero so listings show on the first screen. */}
      <section className="relative z-10 bg-paper pb-16 pt-14 lg:pb-28 lg:pt-20">
        <div className="container-site">
          {/* No animation here: this heading shows instantly on page load. */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Featured properties</p>
              <h2 className="mt-3 text-3xl lg:text-[44px] 2xl:text-[52px]">Homes we&apos;re selling now</h2>
            </div>
            <Button href="/properties" variant="secondary" className="rounded-full">
              View all properties
            </Button>
          </div>
          <RevealGroup className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {properties.slice(0, 3).map((p) => (
              <RevealItem key={p.slug} className="h-full">
                <PropertyCard property={p} />
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      <FeaturedLaunches properties={properties} />
      <WhoIsHousus />
      <PartnersBelt />
      <ServicesTabs />
      <StatementSection />
      <Testimonials reviews={reviews} />
      <FAQSection />
      <ContactSection properties={properties} />
    </>
  );
}
