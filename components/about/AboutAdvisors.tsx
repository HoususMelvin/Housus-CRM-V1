import { AgentPhoto } from "@/components/agents/AgentPhoto";
import Link from "next/link";
import { getPublicAgents } from "@/lib/public-data";
import { whatsappLink } from "@/lib/utils";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { G3Border, G3Clip } from "@/components/ui/G3";

export async function AboutAdvisors() {
  const agents = await getPublicAgents();
  const shown = agents.slice(3, 9);

  return (
    <section id="advisors" className="section scroll-mt-24 bg-surface">
      <div className="container-site">
        <Reveal className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-4">
              <p className="eyebrow shrink-0">Our People</p>
              <span className="h-px w-12 bg-ink/15" aria-hidden />
            </div>
            <h2 className="text-3xl leading-tight lg:text-[44px]">
              Agents who know Kuala Lumpur inside out.
            </h2>
            <p className="mt-4 text-lg text-muted">
              Every Housus agent works the neighbourhoods they sell in, and answers your WhatsApp the same day.
            </p>
          </div>

          <Link
            href="/agents"
            className="eyebrow inline-flex items-center justify-center self-start rounded-full bg-[#2E0F10] px-6 py-3 text-[#E8DED2] transition hover:bg-ink lg:self-end"
          >
            Meet Our People
          </Link>
        </Reveal>

        <RevealGroup className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((advisor, i) => {
            const introHref = whatsappLink(
              `Hi Housus, I'd like a direct introduction to ${advisor.name}.`,
              advisor.phone,
            );
            return (
              <RevealItem key={advisor.name} className={i >= 3 ? "hidden md:block" : undefined}>
                <G3Border
                  radius={14}
                  fallbackClassName="rounded-lg"
                  className="group h-full bg-ink/15"
                  innerClassName="flex h-full flex-col justify-between bg-[#F6F0E8]"
                >
                  <article className="flex h-full flex-col justify-between">
                  <div>
                    <div className="border-b border-ink/15 p-2">
                      <G3Clip radius={10} fallbackClassName="rounded-md" className="overflow-hidden bg-surface">
                        <div
                          className="relative aspect-[4/3] overflow-hidden"
                          style={advisor.photoBg ? { backgroundColor: advisor.photoBg } : undefined}
                        >
                          <AgentPhoto
                            src={advisor.photo}
                            alt={`${advisor.name} — ${advisor.role}`}
                            fill
                            placeholder={typeof advisor.photo === "string" ? undefined : "blur"}
                            sizes="(min-width: 1024px) 31vw, (min-width: 768px) 46vw, 94vw"
                            className="object-contain object-bottom transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          <span className="absolute left-2 top-2 rounded bg-[#2E0F10]/90 px-2 py-0.5 font-sans text-[9px] font-medium uppercase tracking-[0.14em] text-[#E8DED2] sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]">
                            Kuala Lumpur
                          </span>
                        </div>
                      </G3Clip>
                    </div>

                    <div className="space-y-1 p-4">
                      <h3 className="text-xl leading-tight lg:text-2xl">{advisor.name}</h3>
                      <p className="eyebrow text-ink/70">{advisor.role}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-ink/15 bg-paper/70 px-4 py-3">
                    <Link
                      href="/agents"
                      className="text-sm text-muted transition hover:text-ink"
                    >
                      View profile
                    </Link>
                    <a
                      href={introHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="eyebrow text-[#2E0F10] underline underline-offset-4 transition hover:text-ink"
                    >
                      Direct Introduction →
                    </a>
                  </div>
                </article>
                </G3Border>
              </RevealItem>
            );
          })}
        </RevealGroup>

        <div className="mt-8 md:hidden">
          <Link
            href="/agents"
            className="eyebrow inline-flex w-full items-center justify-center rounded-full bg-[#2E0F10] px-6 py-3.5 text-[#E8DED2] transition hover:bg-ink"
          >
            View All Agents
          </Link>
        </div>
      </div>
    </section>
  );
}
