import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, Car, Download, MapPin, ShieldCheck, TrainFront, Trees, Waves } from "lucide-react";
import whatsappLogo from "@/assets/whatsapp-logo.png";
import {
  getAssignedAgentForProperty,
  getPublicProperties,
  getPublicPropertyBySlug,
  getPublicReviews,
} from "@/lib/public-data";
import { FacilityRows, PropertyGallery } from "@/components/properties/PropertyGallery";
import { SectionNav } from "@/components/properties/SectionNav";
import { NearbyPlaces } from "@/components/properties/NearbyPlaces";
import { AgentTourCard } from "@/components/properties/AgentTourCard";
import { Button } from "@/components/ui/SiteButton";
import { FloorPlans } from "@/components/properties/FloorPlans";
import { PropertyMapView } from "@/components/properties/PropertyMapView";
import { EnquiryForm, MobileEnquiryBar } from "@/components/properties/EnquiryForm";
import { formatPriceRange, formatPropertyTitle, formatSizeRange, whatsappLink } from "@/lib/utils";
import { PriceRange } from "@/components/ui/PriceRange";
import { CurrencySelect } from "@/components/ui/CurrencySelect";
import { G3Border, G3Clip } from "@/components/ui/G3";

// Development page, built from wireframe Website/Inspo/01-desktop.png (section numbers in comments).

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;

export async function generateStaticParams() {
  const properties = await getPublicProperties();
  return properties.map((p) => ({ slug: p.slug }));
}

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://housus.co").replace(/\/+$/, "");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getPublicPropertyBySlug(slug);
  const p = found?.property;
  if (!p) return { title: "Property not found" };

  const title = `${formatPropertyTitle(p.name, p.area)} | Housus Real Estate`;
  const description = `${p.usp}. ${formatPriceRange(p.priceFrom, p.priceTo)}.`;
  const firstImg = p.images[0];
  const ogImage = typeof firstImg === "string" ? firstImg : firstImg?.src ?? "/og-housus.png";

  return {
    title,
    description,
    alternates: { canonical: `/properties/${p.slug}` },
    openGraph: {
      type: "website",
      url: `/properties/${p.slug}`,
      title,
      description,
      images: [{ url: ogImage, alt: formatPropertyTitle(p.name, p.area) }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

const ICONS = { train: TrainFront, pool: Waves, building: Building2, trees: Trees, shield: ShieldCheck, car: Car };

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "floor-plans", label: "Floor plans" },
  { id: "facilities", label: "Facilities" },
  { id: "location", label: "Location" },
  { id: "agent", label: "Agent", desktopOnly: true },
];

function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
      <h2 className="text-3xl lg:text-[34px]">{children}</h2>
      {aside && <p className="text-sm text-muted">{aside}</p>}
    </div>
  );
}

export default async function PropertyPage({ params }: Props) {
  const { slug } = await params;
  const [found, allProperties] = await Promise.all([
    getPublicPropertyBySlug(slug),
    getPublicProperties(),
  ]);
  if (!found) notFound();
  const { property: p, details: d } = found;
  const gallery = p.images.filter((img) => img !== d.mapImage);
  const minBed = Math.min(...p.bedrooms);
  const maxBed = Math.max(...p.bedrooms);
  const hasBedrooms = maxBed > 0;
  const bedroomLabel =
    minBed === 0
      ? `Studio - ${maxBed} bedroom${maxBed === 1 ? "" : "s"}`
      : `${minBed === maxBed ? minBed : `${minBed}–${maxBed}`} bedroom${maxBed === 1 ? "" : "s"}`;
  const others = allProperties.filter((x) => x.slug !== p.slug).slice(0, 4);
  const mapsQuery = encodeURIComponent(`${p.name}, ${d.address}`);
  // C-W-62: the Location map is the same live Mapbox map as /properties. Nearby places with coordinates get a pin with their name on it.
  const nearbyPins = d.nearby.flatMap((g) => g.places.flatMap((pl) => (pl.lngLat ? [{ name: pl.name, lngLat: pl.lngLat }] : [])));

  const [assignedAgent, reviews] = await Promise.all([
    getAssignedAgentForProperty(p.name, d.agent),
    getPublicReviews(),
  ]);

  const isViewerOnlyFacility = (name: string) =>
    p.slug === "the-ashbourne" && (name === "Yoga deck" || name === "Yoga lawn" || name === "Golf simulator room");

  const firstImg = p.images[0];
  const schemaImage = typeof firstImg === "string"
    ? firstImg
    : firstImg?.src
      ? `${SITE_URL}${firstImg.src}`
      : `${SITE_URL}/og-housus.png`;

  const propertyJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateListing",
        name: formatPropertyTitle(p.name, p.area),
        description: p.usp,
        url: `${SITE_URL}/properties/${p.slug}`,
        image: schemaImage,
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "MYR",
          lowPrice: p.priceFrom,
          ...(p.priceTo ? { highPrice: p.priceTo } : {}),
          availability: "https://schema.org/InStock",
        },
        about: {
          "@type": "Residence",
          name: p.name,
          address: {
            "@type": "PostalAddress",
            streetAddress: d.address,
            addressLocality: p.area,
            addressRegion: "Kuala Lumpur",
            addressCountry: "MY",
          },
          ...(d.mapLngLat
            ? {
                geo: {
                  "@type": "GeoCoordinates",
                  longitude: d.mapLngLat[0],
                  latitude: d.mapLngLat[1],
                },
              }
            : {}),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Properties", item: `${SITE_URL}/properties` },
          { "@type": "ListItem", position: 3, name: p.name, item: `${SITE_URL}/properties/${p.slug}` },
        ],
      },
    ],
  };

  return (
    <div className="pb-24 lg:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(propertyJsonLd).replace(/</g, "\\u003c") }}
      />
      {/* 02 + 03 · Full-screen photo hero with title (Serhant-style) */}
      <PropertyGallery
        name={p.name}
        subtitle={`${d.subtitleArea ?? p.area}, ${d.city} · Developer: ${d.developer}`}
        images={gallery}
        moreImages={d.facilities
          .filter((f) => !(p.slug === "imperial-residences" && f.name === "Drop off") && !isViewerOnlyFacility(f.name))
          .map((f) => f.image)}
        viewerOnlyImages={[
          ...d.facilities.filter((f) => isViewerOnlyFacility(f.name)).map((f) => f.image),
          ...(d.galleryImages ?? []),
        ]}
      />

      {/* Enquiry form starts beside Project details, so the photos above get the full width */}
      <div className="container-site mt-12 grid gap-10 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div className="min-w-0">
          {/* 04 · Project details (key facts) */}
          <section>
            <SectionTitle>Project details</SectionTitle>
            <div className="overflow-hidden rounded-lg border border-ink/80 bg-surface">
              <div className="grid grid-cols-2 divide-x divide-line border-b border-line">
                <Fact
                  label="Price range"
                  value={
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span><PriceRange from={p.priceFrom} to={p.priceTo} /></span>
                      <CurrencySelect />
                    </span>
                  }
                />
                <Fact label="Size (sq ft)" value={formatSizeRange(p.sizeFrom, p.sizeTo)} />
              </div>
              <div className={`grid grid-cols-1 divide-y divide-line sm:divide-x sm:divide-y-0 ${hasBedrooms ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                <Fact label="Completion" value={p.completion} />
                {hasBedrooms && <Fact label="Bedrooms" value={bedroomLabel} />}
                <Fact label="Total units" value={`${d.totalUnits} units · ${d.storeys} storeys`} />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              Prices as at {d.priceListDate}. Indicative; subject to the developer&apos;s latest price list.
            </p>
          </section>

          {/* 06 · In-page section nav (sticky) */}
          <div className="mt-12">
            <SectionNav sections={SECTIONS} />
          </div>

          {/* 07 · Overview */}
          <section id="overview" className="scroll-mt-40 pt-12">
            <SectionTitle>Overview</SectionTitle>
            <div className="space-y-4 text-[17px] leading-relaxed text-ink/85">
              <p>{d.overview[0]}</p>
              <p>{d.overview[1]}</p>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {d.highlights.map((h) => {
                const Icon = ICONS[h.icon];
                return (
                  <G3Border key={h.title} radius={14} fallbackClassName="rounded-lg" innerClassName="flex gap-4 bg-surface p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <p className="font-semibold">{h.title}</p>
                      <p className="mt-0.5 text-sm text-muted">{h.body}</p>
                    </div>
                  </G3Border>
                );
              })}
            </div>
            {d.brochureUrl && (
              <a href={d.brochureUrl} className="mt-6 inline-flex h-12 items-center gap-2 rounded-md border border-ink/80 px-5 font-medium hover:bg-surface">
                <Download className="h-4 w-4" aria-hidden /> Download brochure (PDF)
              </a>
            )}
          </section>

          {/* 11 · Floor plans */}
          <section id="floor-plans" className="scroll-mt-40 pt-16">
            <SectionTitle>Floor plans</SectionTitle>
            <FloorPlans plans={d.floorPlans} projectName={p.name} agentPhone={assignedAgent.phone} agentName={assignedAgent.name} />
          </section>

          {/* 14 · Viewing call-to-action band */}
          <section className="mt-14">
            <G3Border
              radius={14}
              fallbackClassName="rounded-lg"
              className="bg-ink/80"
              innerClassName="flex flex-col gap-5 bg-surface p-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-lg font-semibold">See the show unit in person</p>
                <p className="mt-1 text-sm text-muted">Book a private viewing of {p.name} with a Housus agent.</p>
                {d.showGallery && <p className="text-sm text-muted">{d.showGallery}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button href="#enquire">Book a viewing</Button>
                <Button href={whatsappLink(assignedAgent.phone ? `Hi ${assignedAgent.name.split(" ")[0]}, I'd like to view the ${p.name} show unit.` : `Hi Housus, I'd like to view the ${p.name} show unit.`, assignedAgent.phone)} external variant="secondary">
                  WhatsApp
                </Button>
              </div>
            </G3Border>
          </section>

          {/* 12 · Facilities */}
          <section id="facilities" className="scroll-mt-40 pt-16">
            <SectionTitle>Facilities</SectionTitle>
            <FacilityRows facilities={d.facilities} />
            <div className="mt-8 grid gap-8 sm:grid-cols-2">
              {d.facilityDecks.map((deck) => (
                <div key={deck.level}>
                  <p className="font-semibold">
                    {deck.level} · {deck.name}
                  </p>
                  <ul className="mt-3 space-y-1.5 text-[15px] text-ink/85">
                    {deck.items.map((it) => (
                      <li key={it} className="flex items-center gap-2">
                        <span className="h-1 w-1 rounded-full bg-ink/60" aria-hidden /> {it}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* 13 · Location */}
          <section id="location" className="scroll-mt-40 pt-16">
            <SectionTitle>Location</SectionTitle>
            <p className="-mt-3 mb-5 flex items-center gap-1.5 text-muted">
              <MapPin className="h-4 w-4" aria-hidden /> {d.address}
            </p>
            <div className="relative">
              <PropertyMapView properties={[{ ...p, lngLat: d.mapLngLat ?? p.lngLat }]} nearby={nearbyPins} className="aspect-[4/3] sm:aspect-[16/7]" />
              <div className="absolute bottom-4 right-4 flex gap-2">
                <a href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-md border border-ink/20 bg-surface px-4 text-sm font-medium shadow-sm hover:bg-paper">
                  Open in Google Maps
                </a>
                <a href={`https://waze.com/ul?q=${mapsQuery}&navigate=yes`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-md border border-ink/20 bg-surface px-4 text-sm font-medium shadow-sm hover:bg-paper">
                  Open in Waze
                </a>
              </div>
            </div>
            <NearbyPlaces groups={d.nearby} />
          </section>

          {/* 15 · Assigned Housus agent */}
          <section id="agent" className="hidden scroll-mt-40 pt-16 lg:block">
            <SectionTitle>Book a viewing with our agent</SectionTitle>
            <AgentTourCard
              propertyName={p.name}
              agent={{ name: assignedAgent.name, photo: assignedAgent.photo, phone: assignedAgent.phone }}
              hasReviews={reviews.some((r) => r.agents?.includes(assignedAgent.name))}
            />
          </section>

          {/* 17 · About the developer (text only) */}
          <section id="developer" className="scroll-mt-40 pt-16">
            <SectionTitle>About the developer</SectionTitle>
            <p className="max-w-3xl text-[17px] leading-relaxed text-ink/85">
              <span className="font-semibold">{d.developer}:</span> {d.developerAbout}
            </p>
            {d.developerProjects.length > 0 && (
              <p className="mt-3 text-sm text-muted">
                Completed projects: {d.developerProjects.map((x) => `${x.name} (${x.year})`).join(" · ")}
              </p>
            )}
          </section>
        </div>

        {/* 05 · Enquiry form, sticky sidebar */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <EnquiryForm
            projectName={p.name}
            details={d}
            propertyId={assignedAgent.propertyId}
            assignedAgent={{ name: assignedAgent.name, photo: assignedAgent.photo, phone: assignedAgent.phone }}
          />
        </aside>
      </div>

      {/* 20 · Other Housus developments */}
      <section className="container-site pb-20 pt-20">
        <SectionTitle>Other developments marketed by Housus</SectionTitle>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {others.map((o) => (
            <Link key={o.slug} href={`/properties/${o.slug}`} className="group">
              <G3Clip radius={10} fallbackClassName="rounded-md" className="relative aspect-[4/3] overflow-hidden bg-ink/5">
                {o.images[0] ? (
                  <Image src={o.images[0]} alt={o.name} fill placeholder={typeof o.images[0] === "string" ? undefined : "blur"} sizes="(min-width: 1024px) 22vw, 45vw" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.16em] text-muted">
                    Photos coming soon
                  </div>
                )}
              </G3Clip>
              <p className="mt-3 font-semibold">{o.name}</p>
              <p className="border-b border-line pb-2 text-sm text-muted">{o.area}</p>
              <p className="mt-2 text-sm text-muted">{formatSizeRange(o.sizeFrom, o.sizeTo)}</p>
              <p className="text-sm text-muted"><PriceRange from={o.priceFrom} to={o.priceTo} /></p>
              <p className="mt-1 text-sm font-medium underline-offset-4 group-hover:underline">View development ›</p>
            </Link>
          ))}
        </div>
      </section>

      {/* F · Floating WhatsApp (desktop) + mobile sticky bar */}
      <a
        href={whatsappLink(assignedAgent.phone ? `Hi ${assignedAgent.name.split(" ")[0]}, I'm interested in ${p.name}.` : `Hi Housus, I'm interested in ${p.name}.`, assignedAgent.phone)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Housus"
        className="fixed bottom-6 right-6 z-40 hidden h-14 w-14 items-center justify-center overflow-hidden rounded-full shadow-xl transition-transform hover:scale-105 lg:flex"
      >
        <Image src={whatsappLogo} alt="" aria-hidden unoptimized className="h-full w-full scale-[1.02] object-cover" />
      </a>
      <MobileEnquiryBar projectName={p.name} agentPhone={assignedAgent.phone} agentName={assignedAgent.name} />
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}
