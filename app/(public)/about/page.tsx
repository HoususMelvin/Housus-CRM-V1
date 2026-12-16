import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import heroResidence from "@assets/home-hero.png";
import cofounders from "@/assets/cofounders-seated.jpg";
import houseV2Cream from "@/assets/house-v2-cream.svg";
import logoV2Cream from "@/assets/logo-v2-cream.svg";
import { Reveal } from "@/components/ui/Reveal";
import { G3Border, G3Clip } from "@/components/ui/G3";
import { TrackRecordBand } from "@/components/about/TrackRecordBand";
import { AboutAdvisors } from "@/components/about/AboutAdvisors";
import { ContactSection } from "@/components/home/ContactSection";
import { getPublicProperties } from "@/lib/public-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About Housus | Kuala Lumpur Luxury Real Estate Advisory",
  description:
    "Housus Real Estate is a Kuala Lumpur luxury property advisory built on real transaction benchmarks, clear numbers and curated KL homes.",
  alternates: { canonical: "/about" },
};

const STORY_PILLARS = [
  {
    index: "01 · Data",
    title: "Data-backed advice",
    text: "Real transaction benchmarks behind every home we recommend.",
  },
  {
    index: "02 · Clarity",
    title: "Clear numbers",
    text: "Straight answers on what a home costs to buy, hold and rent out.",
  },
  {
    index: "03 · Focus",
    title: "Selected KL homes",
    text: "Curated new launches and resale homes across prime neighbourhoods.",
  },
];

const VALUES = [
  {
    roman: "I.",
    title: "Honest advice",
    text: "We tell you what a home is really worth and what it will cost to own, even when it isn't what you hoped to hear.",
  },
  {
    roman: "II.",
    title: "Clients first",
    text: "Every recommendation starts from your goals, whether you are buying a home to live in or a property to rent out.",
  },
  {
    roman: "III.",
    title: "Know the city",
    text: "Our people work the neighbourhoods they sell in: KLCC, Mont Kiara, Bangsar and Damansara Heights.",
  },
  {
    roman: "IV.",
    title: "Fast replies",
    text: "Send us a WhatsApp and you hear back the same day, from the first viewing to the day you get your keys.",
  },
];

export default async function AboutPage() {
  const properties = await getPublicProperties();
  return (
    <div className="bg-paper text-ink">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#2E0F10] pt-24 text-[#E8DED2] lg:pt-28">
        <div className="absolute inset-0">
          <Image
            src={heroResidence}
            alt="Kuala Lumpur luxury residence"
            fill
            priority
            placeholder="blur"
            sizes="100vw"
            className="scale-105 object-cover object-center opacity-25 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2E0F10] via-[#2E0F10]/90 to-[#2E0F10]/75" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2E0F10] via-transparent to-[#2E0F10]/60" />
        </div>

        {/* Clickable Portfolio Frame */}
        <Link
          href="/properties"
          aria-label="View our portfolio in KLCC, Damansara and Bangsar"
          className="group absolute right-14 top-1/2 z-20 hidden w-72 -translate-y-1/2 border border-[#E8DED2]/20 bg-[#2E0F10]/60 p-3.5 transition-colors duration-300 hover:border-[#E8DED2]/45 lg:block xl:right-24 xl:w-80 2xl:right-[max(6rem,calc((100vw-2200px)/2+3.5rem))] 2xl:w-96"
        >
          <span aria-hidden className="pointer-events-none absolute -left-1.5 -top-1.5 h-3 w-3 border-l border-t border-[#E8DED2]/50" />
          <span aria-hidden className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-3 w-3 border-b border-r border-[#E8DED2]/50" />
          <div className="relative isolate aspect-[4/5] overflow-hidden bg-[#2E0F10] [transform:translateZ(0)]">
            <Image
              src={heroResidence}
              alt="Luxury residence in Kuala Lumpur"
              fill
              sizes="320px"
              className="object-cover will-change-transform transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2E0F10]/90 via-[#2E0F10]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-[#E8DED2]">
              <div className="min-w-0">
                <p className="whitespace-nowrap font-sans text-[9px] font-medium uppercase tracking-[0.22em] text-[#E8DED2]/75">
                  View our portfolio
                </p>
                <p className="mt-1 whitespace-nowrap font-serif text-sm italic text-[#E8DED2] xl:text-[15px]">
                  KLCC • Damansara • Bangsar
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap font-sans text-[8px] uppercase tracking-[0.2em] text-[#E8DED2]/60">
                Est. KL
              </span>
            </div>
          </div>
        </Link>

        <div className="container-site relative z-10 py-20 sm:py-28 lg:py-32">
          <div className="max-w-3xl space-y-6">
            <div className="flex items-center gap-4">
              <span className="h-px w-10 bg-taupe" aria-hidden />
              <p className="eyebrow text-taupe">About Housus</p>
            </div>

            <h1 className="text-4xl leading-[1.08] text-[#E8DED2] sm:text-5xl lg:text-6xl 2xl:text-7xl">
              Curated Homes.
              <br />
              Timeless Investments.
            </h1>

            <p className="max-w-2xl text-lg leading-relaxed text-[#E8DED2]/80">
              Housus is a tech-enabled real estate agency in Kuala Lumpur, representing selected new launches and
              resale homes across KLCC, TRX, Damansara Heights, Bangsar and Mont Kiara.
            </p>

            <div className="pt-2">
              <a
                href="#story"
                className="eyebrow inline-flex items-center gap-3 border-b border-taupe pb-2 text-[#E8DED2] transition hover:text-taupe"
              >
                <span>Our Story</span>
                <span aria-hidden>↓</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Our Story */}
      <section id="story" className="section scroll-mt-24 bg-paper">
        <div className="container-site">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Left 5 Columns: Founders Portrait */}
            <Reveal className="lg:col-span-5">
              <G3Clip radius={14} className="relative mx-auto aspect-[2/3] w-full max-w-[400px] overflow-hidden bg-[#2E0F10] lg:mx-0 2xl:max-w-[480px]">
                <Image
                  src={cofounders}
                  alt="Melvin Teh, Christine Cheng and Jonathan Cheng, co-founders of Housus"
                  fill
                  placeholder="blur"
                  sizes="(min-width: 1024px) 400px, 90vw"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2E0F10]/85 via-[#2E0F10]/15 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-[#E8DED2] sm:p-6">
                  <div className="min-w-0">
                    <p className="eyebrow text-taupe">The Co-Founders</p>
                    <p className="mt-1 whitespace-nowrap font-serif text-lg text-[#E8DED2] sm:text-[20px]">
                      Melvin, Christine &amp; Jonathan
                    </p>
                  </div>
                  <Image
                    src={houseV2Cream}
                    alt=""
                    aria-hidden="true"
                    className="h-12 w-10 shrink-0 object-contain opacity-95 sm:h-14 sm:w-11"
                  />
                </div>
              </G3Clip>
            </Reveal>

            {/* Right 7 Columns: Editorial Narrative */}
            <Reveal delay={0.1} className="space-y-6 lg:col-span-7">
              <div className="flex items-center gap-4">
                <p className="eyebrow shrink-0">Our Story</p>
                <span className="h-px flex-1 bg-ink/15" aria-hidden />
              </div>

              <h2 className="text-3xl leading-tight lg:text-[44px]">
                Property advice with the rigour of banking and tech.
              </h2>

              <div className="space-y-4 text-lg text-muted">
                <p>
                  Housus began with three co-founders from banking, technology and corporate careers who felt that
                  buying a prime home in Kuala Lumpur should be as clear as any other big decision.
                </p>
                <p>
                  We built a tech-enabled agency around that idea: data behind every recommendation, clear numbers and
                  fast replies. Today we represent selected new launches and resale homes across KLCC, Mont Kiara,
                  Bangsar and Damansara Heights.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 border-t border-ink/15 pt-6 sm:grid-cols-3">
                {STORY_PILLARS.map((pillar) => (
                  <div key={pillar.index}>
                    <p className="eyebrow text-ink/70">{pillar.index}</p>
                    <p className="mt-1.5 font-serif text-xl text-ink">{pillar.title}</p>
                    <p className="mt-1 text-sm text-muted">{pillar.text}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Section 2: Track Record 3 Metrics Band */}
      <TrackRecordBand />

      {/* Section 3: What We Stand For — Our Values */}
      <section id="values" className="section scroll-mt-24 bg-paper">
        <div className="container-site">
          <Reveal className="mb-12 max-w-2xl">
            <div className="mb-3 flex items-center gap-4">
              <p className="eyebrow shrink-0">Our Values</p>
              <span className="h-px w-12 bg-ink/15" aria-hidden />
            </div>
            <h2 className="text-3xl leading-tight lg:text-[44px]">What we stand for</h2>
            <p className="mt-4 text-lg text-muted">
              The principles behind every client we look after and every home we sell.
            </p>
          </Reveal>

          <Reveal>
            <G3Border
              radius={16}
              fallbackClassName="rounded-lg"
              className="bg-ink/15"
              innerClassName="grid grid-cols-1 overflow-hidden bg-surface lg:grid-cols-12"
            >
              {/* Left 5 Columns: Deep Burgundy Brand Monolith */}
              <div className="relative min-h-[320px] overflow-hidden border-b border-ink/15 bg-[#2E0F10] lg:col-span-5 lg:border-b-0 lg:border-r">
                <Image
                  src={logoV2Cream}
                  alt="Housus Real Estate logo"
                  fill
                  sizes="(min-width: 1024px) 42vw, 100vw"
                  className="object-contain p-10"
                />
              </div>

              {/* Right 7 Columns: 2x2 Architectural Hairline Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:col-span-7">
                {VALUES.map((val, i) => (
                  <div
                    key={val.roman}
                    className={`flex flex-col justify-between p-8 transition hover:bg-paper/40 sm:p-10 ${
                      i === 0
                        ? "border-b border-ink/15 sm:border-r"
                        : i === 1
                          ? "border-b border-ink/15"
                          : i === 2
                            ? "border-b border-ink/15 sm:border-b-0 sm:border-r"
                            : ""
                    }`}
                  >
                    <div>
                      <div className="mb-5">
                        <span className="font-serif text-2xl text-ink">{val.roman}</span>
                      </div>
                      <h3 className="text-2xl leading-tight lg:text-[28px]">{val.title}</h3>
                      <p className="mt-3 text-lg text-muted">{val.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </G3Border>
          </Reveal>
        </div>
      </section>

      {/* Section 4: Our People */}
      <AboutAdvisors />

      {/* Site standard Contact section */}
      <ContactSection properties={properties} />
    </div>
  );
}
