"use client";

import { properties as staticProperties, type Property } from "@/data/properties";
import { Button } from "@/components/ui/SiteButton";
import { Belt } from "@/components/ui/Belt";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { LaunchCard } from "@/components/properties/LaunchCard";

// Card width as a share of the screen: on desktop a card is 1/3 of the screen,
// so you see about 3 cards at once, on a laptop or a big monitor alike.
const CARD_VW = { desktop: 33, tablet: 55, phone: 80 };

// New Launches conveyor belt. Drift, hover and arrow behaviour live in the shared Belt component.
export function FeaturedLaunches({ properties = staticProperties }: { properties?: Property[] }) {
  const launches = properties.filter((p) => p.type === "new-launch");
  return (
    <section className="section overflow-hidden bg-ink text-white">
      <Reveal className="container-site flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/60">New launches</p>
          <h2 className="mt-3 text-3xl leading-tight lg:text-[44px] 2xl:text-[52px]">The newest developments in Kuala Lumpur</h2>
          <p className="mt-3 max-w-lg text-white/70">Be first in line for units, floor plans and launch prices.</p>
        </div>
        <Button href="/new-launches" className="rounded-full bg-surface text-ink hover:bg-surface/90">
          View all launches
        </Button>
      </Reveal>

      {/* Scroll load-in: the cards fade up one after another as the belt comes into view. The wrapper carries
          the card width because the belt measures its first child. */}
      <RevealGroup>
      <Belt
        className="mt-12"
        count={launches.length}
        fade="from-ink"
        arrowLabels={["Previous development", "Next development"]}
        renderItem={(i, isCopy) => (
          <RevealItem className="w-[80vw] shrink-0 sm:w-[55vw] lg:w-[33vw]">
            <LaunchCard
              property={launches[i]}
              widths={CARD_VW}
              aspect={4.2 / 3}
              hidden={isCopy}
              className="w-full"
            />
          </RevealItem>
        )}
      />
      </RevealGroup>
    </section>
  );
}
