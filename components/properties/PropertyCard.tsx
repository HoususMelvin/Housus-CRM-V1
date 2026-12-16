import Image from "next/image";
import Link from "next/link";
import { LISTING_TYPE_LABEL, type Property } from "@/data/properties";
import { Button } from "@/components/ui/SiteButton";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { PriceRange } from "@/components/ui/PriceRange";
import { formatPropertyTitle, formatSizeRange } from "@/lib/utils";
import { getPropertyDetails } from "@/data/propertyDetails";
import { G3Clip } from "@/components/ui/G3";

export function PropertyCard({ property: p }: { property: Property }) {
  const hasBeds = p.bedrooms.length > 0;
  const minBeds = hasBeds ? Math.min(...p.bedrooms) : 0;
  const maxBeds = hasBeds ? Math.max(...p.bedrooms) : 0;
  const agentPhone = p.agentPhone ?? getPropertyDetails(p, 0).agent.phone;
  const beds = !hasBeds
    ? null
    : minBeds === maxBeds
      ? minBeds === 0
        ? "Studio"
        : `${minBeds} ${minBeds === 1 ? "bed" : "beds"}`
      : minBeds === 0
        ? `Studio - ${maxBeds} beds`
        : `${minBeds}–${maxBeds} beds`;
  return (
    <article className="group flex h-full flex-col">
      <G3Clip radius={14} className="overflow-hidden bg-ink/5">
        <Link href={`/properties/${p.slug}`} className="relative block aspect-[4/3] overflow-hidden">
        {p.images[0] ? (
          <Image
            src={p.images[0]}
            alt={p.name}
            fill
            sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw"
            placeholder={typeof p.images[0] === "string" ? undefined : "blur"}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.16em] text-muted">
            Photos coming soon
          </div>
        )}
          <span className="absolute left-3 top-3 rounded bg-surface px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink">
            {LISTING_TYPE_LABEL[p.type]}
          </span>
        </Link>
      </G3Clip>
      <div className="flex flex-1 flex-col pt-4">
        <p className="text-lg font-semibold"><PriceRange from={p.priceFrom} to={p.priceTo} /></p>
        <Link href={`/properties/${p.slug}`} className="mt-0.5 text-[17px] hover:underline">
          {formatPropertyTitle(p.name, p.area)}
        </Link>
        <p className="mt-auto pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          {beds && (
            <>
              {beds} <span aria-hidden>•</span>{" "}
            </>
          )}
          {formatSizeRange(p.sizeFrom, p.sizeTo)} <span aria-hidden>•</span> {p.tenure}
        </p>
        <div className="mt-4 flex gap-2">
          <Button href={`/properties/${p.slug}`} variant="secondary" className="h-10 flex-1 px-3">
            View details
          </Button>
          <WhatsAppButton className="h-10 flex-1 px-3" label="Enquire" message={`Hi Housus, I'm interested in ${formatPropertyTitle(p.name, p.area)}.`} phone={agentPhone} />
        </div>
      </div>
    </article>
  );
}
