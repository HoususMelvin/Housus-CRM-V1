import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import type { Property } from "@/data/properties";
import { cn } from "@/lib/utils";
import { G3Clip } from "@/components/ui/G3";

type Widths = { desktop: number; tablet: number; phone: number }; // card width as % of screen width

// Photo-first development card: the photo fills the card, only the name and location sit on it.
// Used by the homepage New Launches belt and the /new-launches page, so both always match.
export function LaunchCard({
  property: p,
  widths,
  aspect,
  className,
  hidden = false,
}: {
  property: Property;
  widths: Widths;
  aspect: number; // card height ÷ width
  className?: string;
  hidden?: boolean; // duplicate copy in the looping belt: hide from screen readers and keyboard
}) {
  const img = p.images[0];
  // Wide photos are cropped to fill taller cards, so the photo is drawn wider than the card.
  // Tell the browser that rendered width, otherwise it downloads a small file and stretches it.
  const drawn = (vw: number) => {
    const ratio = img && typeof img !== "string" ? img.width / img.height : 1.78;
    return Math.ceil(Math.max(vw, vw * aspect * ratio));
  };
  const sizes = `(min-width: 1024px) ${drawn(widths.desktop)}vw, (min-width: 640px) ${drawn(widths.tablet)}vw, ${drawn(widths.phone)}vw`;

  return (
    <G3Clip radius={14} className={cn("overflow-hidden bg-ink", className)}>
      <Link
        href={`/properties/${p.slug}`}
        aria-hidden={hidden || undefined}
        tabIndex={hidden ? -1 : undefined}
        className="group relative block h-full w-full overflow-hidden text-white"
        style={{ aspectRatio: `1 / ${aspect}` }}
      >
      {img && (
        <Image
          src={img}
          alt={hidden ? "" : p.name}
          fill
          sizes={sizes}
          quality={95}
          placeholder={typeof img === "string" ? undefined : "blur"}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 lg:p-6">
        <h3 className="text-[28px] leading-tight lg:text-[clamp(28px,2.2vw,44px)]">{p.name}</h3>
        <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
          <MapPin className="h-3 w-3" aria-hidden /> {p.area}
        </p>
      </div>
    </Link>
    </G3Clip>
  );
}
