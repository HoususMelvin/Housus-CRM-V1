"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { MessageCircle, Search, X } from "lucide-react";
import type { PublicAgent as Agent } from "@/lib/public-data";
import type { Review } from "@/data/reviews";
import { whatsappLink } from "@/lib/utils";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/SiteButton";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { AgentReviews } from "@/components/agents/AgentReviews";

const EASE = [0.22, 1, 0.36, 1] as const;

type Props = {
  founders: Agent[];
  advisors: Agent[];
  reviews: Review[];
};

function AgentCard({
  agent,
  reviews,
  surface = "white",
  cover = false,
}: {
  agent: Agent;
  reviews: Review[];
  surface?: "white" | "paper";
  cover?: boolean;
}) {
  const firstName = agent.name.split(" ")[0];
  const waHref = whatsappLink(`Hi ${firstName}, I found you on the Housus website.`, agent.phone);

  return (
    <article
      className={`group flex h-full flex-col justify-between overflow-hidden rounded-lg border border-line transition-colors duration-300 hover:border-oxblood/50 ${
        surface === "white" ? "bg-surface" : "bg-paper/45"
      }`}
    >
      <div>
        <div className="border-b border-line p-2">
          <div
            className="relative aspect-[4/3] overflow-hidden rounded-md bg-surface"
            style={agent.photoBg ? { backgroundColor: agent.photoBg } : undefined}
          >
            <Image
              src={agent.photo}
              alt={`${agent.name} — ${agent.role}`}
              fill
              placeholder={typeof agent.photo === "string" ? undefined : "blur"}
              sizes="(min-width: 1536px) 18vw, (min-width: 1024px) 23vw, (min-width: 640px) 46vw, 94vw"
              className={`transition-transform duration-500 group-hover:scale-[1.03] ${
                cover ? "object-cover object-[center_20%]" : "object-contain object-bottom"
              }`}
            />
          </div>
        </div>

        <div className="p-4">
          <h3 className="font-serif text-xl leading-tight text-ink lg:text-2xl">{agent.name}</h3>
          <p className="mt-1 text-sm text-muted">{agent.role}</p>
          {agent.ren && (
            <p className="mt-0.5 text-xs font-medium tracking-wide text-muted">{agent.ren}</p>
          )}
          <AgentReviews agent={agent} reviews={reviews} />
        </div>
      </div>

      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`flex items-center justify-between border-t border-line px-4 py-3 text-sm font-medium text-ink transition-colors duration-200 hover:bg-[#2E0F10] hover:text-[#E8DED2] ${
          surface === "white" ? "bg-paper/35" : "bg-paper/75"
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-oxblood transition-colors group-hover:text-current" aria-hidden />
          <span>Message {firstName}</span>
        </span>
        <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">
          →
        </span>
      </a>
    </article>
  );
}

export function AgentsRoster({ founders, advisors, reviews }: Props) {
  const [query, setQuery] = useState("");
  const reduce = useReducedMotion();
  const q = query.trim().toLowerCase();

  const filteredFounders = useMemo(
    () =>
      founders.filter(
        (a) => !q || a.name.toLowerCase().includes(q) || a.role.toLowerCase().includes(q),
      ),
    [founders, q],
  );

  const filteredAdvisors = useMemo(
    () =>
      advisors.filter(
        (a) => !q || a.name.toLowerCase().includes(q) || a.role.toLowerCase().includes(q),
      ),
    [advisors, q],
  );

  const reviewsFor = (name: string) => reviews.filter((r) => r.agents?.includes(name));
  const hasAnyResults = filteredFounders.length > 0 || filteredAdvisors.length > 0;

  return (
    <>
      <Section id="leadership" tone="paper" className="!pt-4 lg:!pt-6">
        <motion.div
          className="mb-8 flex flex-col justify-between gap-4 border-y border-line py-3 sm:flex-row sm:items-center"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: EASE }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="eyebrow text-oxblood">01 / Leadership</span>
            <span className="h-px w-5 bg-taupe" aria-hidden />
            <span className="eyebrow text-ink">Co-Founders</span>
          </div>

          <div className="relative w-full shrink-0 sm:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find an agent by name…"
              aria-label="Find an agent by name"
              className="field-sm pl-10 pr-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </motion.div>

        {filteredFounders.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredFounders.map((a, i) => (
              <motion.div
                key={a.name}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.28 + i * 0.08, ease: EASE }}
              >
                <AgentCard agent={a} reviews={reviewsFor(a.name)} surface="white" cover />
              </motion.div>
            ))}
          </div>
        ) : !hasAnyResults ? (
          <div className="rounded-lg border border-line bg-surface p-10 text-center">
            <p className="font-serif text-2xl text-ink">No team member matches &ldquo;{query}&rdquo;.</p>
            <Button variant="secondary" onClick={() => setQuery("")} className="mt-4">
              Show everyone
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted">No co-founders match &ldquo;{query}&rdquo;.</p>
        )}
      </Section>

      {filteredAdvisors.length > 0 && (
        <Section id="advisors" tone="white">
          <Reveal className="mb-8 flex flex-col justify-between gap-2 border-y border-line py-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow text-oxblood">02 / Advisory Roster</span>
              <span className="h-px w-5 bg-taupe" aria-hidden />
              <span className="eyebrow text-ink">Private Client Advisors</span>
            </div>
            <span className="text-xs text-muted">Kuala Lumpur Residential Specialists</span>
          </Reveal>

          <RevealGroup key={q ? "filtered" : "all"} className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {filteredAdvisors.map((a) => (
              <RevealItem key={a.name}>
                <AgentCard agent={a} reviews={reviewsFor(a.name)} surface="paper" />
              </RevealItem>
            ))}
          </RevealGroup>
        </Section>
      )}
    </>
  );
}
