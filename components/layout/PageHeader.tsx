import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import homeHero from "@assets/home-hero.png";

type Props = {
  eyebrow: string;
  title: string;
  text?: string;
  image?: StaticImageData | null; // null: plain dark background, no photo
  tall?: boolean; // same height as the homepage hero
  shade?: boolean; // dark shade over the photo; on by default, turn off for photos that are already dark
  children?: ReactNode; // optional content between the navigation bar and the heading, e.g. conveyor belts
  background?: ReactNode; // replaces the photo with live content, e.g. the properties map; clicks pass through the heading to it
};

const STAGGER_S = 0.06; // delay between one word and the next

// Each word sits in a clipped box and slides up into view, one after another.
function RisingWords({ text, startDelay = 0 }: { text: string; startDelay?: number }) {
  return text.split(" ").map((word, i) => (
    <span key={i}>
      <span className="word-mask">
        <span className="word-rise" style={{ animationDelay: `${startDelay + i * STAGGER_S}s` }}>
          {word}
        </span>
      </span>{" "}
    </span>
  ));
}

// Shared top-of-page photo band for every inner page. The photo is still; the words slide up into view.
// A dark shade sits over the photo by default so the white text is readable.
export function PageHeader({ eyebrow, title, text, image = homeHero, tall = true, shade = true, children, background }: Props) {
  const titleStart = 0.1;
  const textStart = titleStart + title.split(" ").length * STAGGER_S + 0.1;
  return (
    <section className={`page-header relative flex flex-col justify-end overflow-hidden bg-ink text-white ${tall ? "min-h-[88svh]" : "min-h-[44vh]"}`}>
      {background && (
        <>
          <div className="absolute inset-0">{background}</div>
          {/* Dark fades at the top (behind the navigation bar) and bottom (behind the heading) keep the white text readable. */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/40 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
        </>
      )}
      {!background && image && <Image src={image} alt="" fill priority placeholder="blur" sizes="100vw" className="object-cover" />}
      {!background && image && shade && <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/60" />}
      {children && <div className="relative flex flex-1 flex-col justify-center overflow-hidden pt-24">{children}</div>}
      <div className={`container-site pointer-events-none relative pb-10 lg:pb-14 ${children ? "pt-6" : "pt-32"}`}>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/70">
          <RisingWords text={eyebrow} />
        </p>
        <h1 className="mt-3 text-4xl leading-tight lg:text-6xl" aria-label={title}>
          <span aria-hidden>
            <RisingWords text={title} startDelay={titleStart} />
          </span>
        </h1>
        {text && (
          <p className="mt-4 max-w-2xl text-lg text-white/80">
            <RisingWords text={text} startDelay={textStart} />
          </p>
        )}
      </div>
    </section>
  );
}
