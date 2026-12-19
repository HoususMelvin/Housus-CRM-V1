import type { Metadata } from "next";
import { getPublicAgents, getPublicProperties, getPublicReviews } from "@/lib/public-data";

export const revalidate = 60;
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/SiteButton";
import { Reveal } from "@/components/ui/Reveal";
import { AgentsRoster } from "@/components/agents/AgentsRoster";
import { ContactSection } from "@/components/home/ContactSection";

export const metadata: Metadata = {
  title: "Kuala Lumpur Luxury Real Estate Agents | Housus Real Estate",
  description:
    "Meet Housus Real Estate's dedicated property advisors in Kuala Lumpur. Get data-backed guidance on luxury condos, landed homes and new launches.",
  alternates: { canonical: "/agents" },
};

const STAGGER_S = 0.06;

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

export default async function AgentsPage() {
  const [agents, reviews, properties] = await Promise.all([
    getPublicAgents(),
    getPublicReviews(),
    getPublicProperties(),
  ]);
  const founders = agents.slice(0, 3);
  const advisors = [...agents.slice(3)].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <section className="bg-paper pb-6 pt-28 lg:pb-8 lg:pt-36">
        <div className="container-site">
          <p className="eyebrow text-oxblood">
            <RisingWords text="Our Team" />
          </p>
          <h1 className="mt-2 text-4xl leading-tight text-ink lg:text-5xl" aria-label="Meet Our People">
            <span aria-hidden>
              <RisingWords text="Meet Our People" startDelay={0.08} />
            </span>
          </h1>
          <p className="mt-3 text-lg text-muted">
            <RisingWords
              text="Every Housus agent works the neighbourhoods they sell in, and answers your WhatsApp the same day."
              startDelay={0.28}
            />
          </p>
        </div>
      </section>

      <AgentsRoster founders={founders} advisors={advisors} reviews={reviews} />

      <Section tone="paper">
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <div className="mb-3 flex items-center gap-4">
              <p className="eyebrow shrink-0 text-oxblood">Careers</p>
              <span className="h-px w-12 bg-ink/15" aria-hidden />
            </div>
            <h2 className="text-3xl leading-tight lg:text-[44px]">Join the Housus team</h2>
            <p className="mt-3 text-lg text-muted">
              We&apos;re building a team of disciplined advisors across Kuala Lumpur. If you care about clear numbers and fast replies, we&apos;d like to hear from you.
            </p>
          </div>
          <Button href="/careers" variant="primary" className="shrink-0 self-start lg:self-center">
            Explore Careers →
          </Button>
        </Reveal>
      </Section>

      <ContactSection properties={properties} />
    </>
  );
}
