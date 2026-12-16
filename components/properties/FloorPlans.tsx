"use client";

import Image from "next/image";
import { useCallback, useState, type ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { FacilityLightbox } from "@/components/properties/PropertyGallery";
import { PriceRange } from "@/components/ui/PriceRange";
import type { FloorPlan } from "@/data/propertyDetails";
import { cn, SHOW_PRICES, whatsappLink } from "@/lib/utils";
import { G3Border } from "@/components/ui/G3";

// Floor plans (wireframe 11): bedroom filter above when multiple bedroom counts exist, unit type pills below, plan image left, unit facts right.
function bedroomLabel(beds: number) {
  if (beds === 0) return "Studio";
  return beds === 1 ? "1 Bedroom" : `${beds} Bedrooms`;
}

export function FloorPlans({ plans, projectName, agentPhone, agentName }: { plans: FloorPlan[]; projectName: string; agentPhone?: string; agentName?: string }) {
  const bedCounts = Array.from(new Set(plans.map((p) => p.bedrooms))).sort((a, b) => a - b);
  const [selectedBed, setSelectedBed] = useState<number>(bedCounts[0] ?? 0);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);

  const close = useCallback(() => setOpen(false), []);

  const showBedTabs = bedCounts.length > 1;
  const visiblePlans = showBedTabs ? plans.filter((p) => p.bedrooms === selectedBed) : plans;
  const plan = visiblePlans[i] ?? visiblePlans[0];
  if (!plan) return null;

  const selectBed = (beds: number) => {
    setSelectedBed(beds);
    setI(0);
  };

  // The pop-up slides through every unit type that has a plan image.
  const withImage = plans.flatMap((p) => (p.image ? [{ type: p.type, image: p.image }] : []));

  const rows: [string, ReactNode][] = [
    ...(plan.level ? ([["Level", plan.level]] as [string, ReactNode][]) : []),
    ["Layout", plan.layoutLabel ?? `${plan.bedrooms === 0 ? "Studio" : `${plan.bedrooms}${plan.plusOne ? "+1" : ""} bed`}${plan.study ? " + study" : ""} · ${plan.bathrooms} bath`],
    ["Built-up", `${plan.builtUp.toLocaleString("en-MY")} sq ft (${Math.round(plan.builtUp * 0.0929)} m²)`],
    ["Price range", <PriceRange key="price" from={plan.priceFrom} to={plan.priceTo} />],
  ];

  return (
    <div>
      {showBedTabs && (
        <div className="mb-4 flex flex-wrap gap-6 border-b border-line" role="tablist" aria-label="Bedroom categories">
          {bedCounts.map((beds) => {
            const active = selectedBed === beds;
            return (
              <button
                key={beds}
                role="tab"
                aria-selected={active}
                onClick={() => selectBed(beds)}
                className={cn(
                  "-mb-px border-b-2 pb-3 text-sm font-medium transition-colors",
                  active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink",
                )}
              >
                {bedroomLabel(beds)}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Unit types">
        {visiblePlans.map((p, idx) => (
          <button
            key={p.type}
            role="tab"
            aria-selected={i === idx}
            onClick={() => setI(idx)}
            className={cn(
              "h-10 rounded-full border px-4 text-sm transition-colors",
              i === idx ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink/40",
            )}
          >
            {p.type}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]" role="tabpanel">
        {/* Floor plan images have white backgrounds, so the frame is white too */}
        <G3Border
          radius={14}
          fallbackClassName="rounded-lg"
          innerClassName={cn("relative aspect-[3309/2339] overflow-hidden", plan.image ? "bg-white" : "bg-surface")}
        >
          {plan.image ? (
            <button type="button" onClick={() => setOpen(true)} aria-label={`Enlarge ${plan.type} floor plan`} className="absolute inset-0 cursor-zoom-in">
              <Image src={plan.image} alt={`${projectName} ${plan.type} floor plan`} fill sizes="60vw" className="object-contain" />
            </button>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center text-muted">
              <svg viewBox="0 0 120 90" className="h-28 w-36 text-line" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <rect x="4" y="4" width="112" height="82" />
                <path d="M4 46h50M54 4v60M54 64h62M86 64v22M80 4v30h36" />
              </svg>
              <p className="text-sm">The {plan.type} floor plan will appear here.</p>
            </div>
          )}
        </G3Border>
        <div className="flex flex-col">
          <dl className="divide-y divide-line border-y border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3.5 text-[15px]">
                <dt className="shrink-0 text-muted">{k}</dt>
                <dd className="ml-auto text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {(() => {
            const hasPrice = SHOW_PRICES && plan.priceFrom > 0;
            const greeting = agentPhone ? `Hi${agentName ? ` ${agentName.split(" ")[0]}` : ""}` : "Hi Housus";
            const message = hasPrice
              ? `${greeting}, I'm interested in ${plan.type} at ${projectName}.`
              : `${greeting}, please send me the ${plan.type} price for ${projectName}.`;
            return (
              <a
                href={whatsappLink(message, agentPhone)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-ink px-4 text-[15px] font-medium text-white transition-colors hover:bg-ink/85"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />{" "}
                {hasPrice ? "Contact agent on WhatsApp" : "Get price on WhatsApp"}
              </a>
            );
          })()}
        </div>
      </div>

      {open && plan.image && <FacilityLightbox group={{ name: "Floor plans", images: withImage.map((p) => p.image) }} names={withImage.map((p) => p.type)} start={withImage.findIndex((p) => p.type === plan.type)} onClose={close} contain />}
    </div>
  );
}
