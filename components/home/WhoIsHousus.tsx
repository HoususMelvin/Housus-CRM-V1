import Image from "next/image";
import cofounders from "@/assets/cofounders-portrait.jpg";
import houseV2Cream from "@/assets/house-v2-cream.svg";
import houseV2Mahogany from "@/assets/house-v2-mahogany.svg";
import { Reveal } from "@/components/ui/Reveal";
import { G3Border, G3Clip } from "@/components/ui/G3";
import { StatsGrid } from "@/components/home/StatementSection";

// Homepage "Who is Housus": heading + copy on the left, framed co-founders portrait on the right,
// and the three figures in a full-width 3-column strip underneath.
export function WhoIsHousus() {
  return (
    <section id="team" className="section scroll-mt-24 bg-paper">
      <div className="container-site">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_400px] lg:gap-14 2xl:grid-cols-[1fr_480px] 2xl:gap-20">
          <Reveal className="relative min-w-0">
            <Image
              src={houseV2Mahogany}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 top-1/2 hidden h-auto w-[360px] -translate-y-[44%] opacity-[0.05] lg:block xl:-right-28 xl:w-[400px]"
            />

            <div className="relative z-10">
              <div className="flex items-center gap-4">
                <span className="h-px w-8 bg-ink/40" aria-hidden />
                <p className="eyebrow">Who is Housus</p>
              </div>
              <h2 className="mt-4 text-3xl leading-tight lg:text-[44px] 2xl:text-[52px]">
                Kuala Lumpur&apos;s finest homes, sold by people who know the city
              </h2>
              <div className="mt-5 space-y-4 text-lg text-muted">
                <p>
                  Housus is a tech-enabled agency for Kuala Lumpur&apos;s prime homes. It was founded by professionals from
                  banking, technology and corporate backgrounds. We bring the rigour of those industries to property:
                  data-backed advice, clear numbers and fast replies.
                </p>
                <p>
                  We represent selected new launches and resale homes across KLCC, Mont Kiara, Bangsar and Damansara
                  Heights, for buyers in Malaysia and from Taiwan, Singapore and Hong Kong.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal
            variant="clip"
            delay={0.1}
            className="relative z-10 mx-auto w-full max-w-[400px] 2xl:max-w-[480px]"
          >
            <G3Border
              radius={16}
              fallbackClassName="rounded-lg"
              className="bg-ink/15"
              innerClassName="bg-[#FAF6F1] p-3 sm:p-4"
            >
              <G3Clip radius={12} fallbackClassName="rounded-md" className="relative aspect-[2/3] overflow-hidden bg-[#2E0F10]">
              <Image
                src={cofounders}
                alt="Melvin Teh, Christine Cheng and Jonathan Cheng, co-founders of Housus"
                fill
                placeholder="blur"
                sizes="(min-width: 1024px) 380px, 90vw"
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2E0F10]/85 via-[#2E0F10]/15 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-[#E8DED2]">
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
            </G3Border>
          </Reveal>
        </div>

        <Reveal delay={0.15} className="mt-12">
          <StatsGrid />
        </Reveal>
      </div>
    </section>
  );
}
