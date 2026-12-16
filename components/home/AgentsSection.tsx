import { AgentPhoto } from "@/components/agents/AgentPhoto";
import Link from "next/link";
import { getPublicAgents } from "@/lib/public-data";
import { Button } from "@/components/ui/SiteButton";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { G3Clip } from "@/components/ui/G3";

// Homepage "Our People" (was "Our agents") (3 Dec, arranged like the Novalux "Our Agents" block): heading and a short line on the left,
// "Meet Our People" on the right, then three agents' passport photos in a grid. Every card and the button open /agents.
// The three co-founders are left out here: they are in Who is Housus just above.
// /about passes count={6} and its own background (like the Novalux About page's 3 x 2 team grid).
export async function AgentsSection({ count = 3, className = "bg-paper" }: { count?: number; className?: string }) {
  const agents = await getPublicAgents();
  const shown = agents.slice(3, 3 + count);
  return (
    <section id="agents" className={`section scroll-mt-24 ${className}`}>
      <div className="container-site">
        <Reveal className="grid items-end gap-6 lg:grid-cols-[2fr_1fr] lg:gap-12">
          <div className="min-w-0">
            <p className="eyebrow">Our People</p>
            {/* PLACEHOLDER copy: confirm with the client. */}
            <h2 className="mt-3 text-3xl leading-tight lg:text-[44px] 2xl:text-[52px]">Agents who know Kuala Lumpur inside out</h2>
            <p className="mt-5 text-lg text-muted">
              Every Housus agent works the neighbourhoods they sell in, and answers your WhatsApp the same day.
            </p>
          </div>
          <Button href="/agents" className="justify-self-start lg:justify-self-end">
            Meet Our People
          </Button>
        </Reveal>

        <RevealGroup className="mt-10 grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((a) => (
            <RevealItem key={a.name}>
              <Link href="/agents" className="group block">
                <G3Clip radius={14} className="overflow-hidden bg-surface">
                  <div
                    className="relative aspect-[4/3] overflow-hidden"
                    style={a.photoBg ? { backgroundColor: a.photoBg } : undefined}
                  >
                    <AgentPhoto
                      src={a.photo}
                      alt={a.name}
                      fill
                      placeholder={typeof a.photo === "string" ? undefined : "blur"}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-contain object-bottom transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                </G3Clip>
                <div className="mt-4 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xl font-medium">{a.name}</p>
                  </div>
                  <span
                    aria-hidden
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-ink text-paper transition-transform duration-200 group-hover:translate-x-0.5"
                  >
                    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M6 3l5 5-5 5" />
                    </svg>
                  </span>
                </div>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
