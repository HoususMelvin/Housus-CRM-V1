import Link from "next/link";
import { getPublicAgents, getPublicReviews } from "@/lib/public-data";
import { AgentCard } from "@/components/agents/AgentsRoster";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";

export async function AboutAdvisors() {
  const [agents, reviews] = await Promise.all([getPublicAgents(), getPublicReviews()]);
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
          {shown.map((advisor, i) => (
            <RevealItem key={advisor.name} className={i >= 3 ? "hidden md:block" : undefined}>
              <AgentCard
                agent={advisor}
                reviews={reviews.filter((r) => r.agents?.includes(advisor.name))}
                surface="paper"
              />
            </RevealItem>
          ))}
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
