"use client";

import { useMemo, useState } from "react";
import { DEFAULT_FILTERS, filterProperties, properties as staticProperties, type Property, type PropertyFilters } from "@/data/properties";
import { PropertyFilterBar } from "@/components/properties/PropertyFilterBar";
import { Reveal } from "@/components/ui/Reveal";
import { PhotoSlideshow } from "@/components/home/StatementSection";

export function HeroSection({ properties = staticProperties }: { properties?: Property[] }) {
  const [filters, setFilters] = useState<PropertyFilters>(DEFAULT_FILTERS);
  const heroPhotos = useMemo(
    () => properties.filter((p) => p.images.length > 0 && p.slug !== "imperial-residences").map((p) => p.images[0]),
    [properties],
  );
  const matches = useMemo(() => filterProperties(properties, filters), [properties, filters]);
  const active = filters.price !== "any" || filters.bedrooms !== 0 || filters.size !== "any";
  const n = matches.length;

  // Starts under the navbar (64px, 68px from 1024px) and fills the rest of the screen (Aariz, 4 Dec).
  return (
    <section className="relative isolate mt-16 flex h-[calc(100svh-64px)] min-h-[600px] items-center overflow-hidden bg-ink text-white lg:mt-[68px] lg:h-[calc(100svh-68px)]">
      <PhotoSlideshow photos={heroPhotos} sizes="100vw" dotsAt="bottom-6" priorityFirst />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-black/40 via-black/25 to-black/70" />

      <div className="container-site pointer-events-none relative z-[3] py-28 text-center">
        <Reveal y={20} className="pointer-events-auto">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-white/80">Housus Real Estate · Kuala Lumpur</p>
          <h1 className="mt-4 text-[40px] leading-[1.05] [text-shadow:0_2px_24px_rgba(0,0,0,0.35)] sm:text-5xl lg:whitespace-nowrap lg:text-[min(54px,3.4vw)] 2xl:text-[min(64px,3.4vw)]">
            Explore the most luxurious residences in Kuala Lumpur
          </h1>
        </Reveal>

        {/* Plain GET form: Search still sends the visitor to /properties with these filters in the URL. */}
        <Reveal delay={0.15} y={20} className="pointer-events-auto">
          <div className="mt-8">
            <PropertyFilterBar value={filters} onChange={setFilters} g3 />

            <p aria-live="polite" className="mt-4 text-sm text-white/85">
              {!active
                ? " "
                : n === 0
                  ? "No properties match yet. Try a wider price range."
                  : `${n} ${n === 1 ? "property matches" : "properties match"}. Press Search to see ${n === 1 ? "it" : "them"}.`}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
