"use client";

import { useMemo, useRef, useState } from "react";
import { AgentPhoto } from "@/components/agents/AgentPhoto";
import { useG3ClipPath } from "@/lib/g3";
import { motion, useReducedMotion } from "framer-motion";
import { MessageCircle, Search, X } from "lucide-react";
import type { PublicAgent as Agent } from "@/lib/public-data";
import type { Review } from "@/data/reviews";
import { whatsappLink } from "@/lib/utils";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/SiteButton";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { AgentReviews, Stars } from "@/components/agents/AgentReviews";

const EASE = [0.22, 1, 0.36, 1] as const;

type Props = {
  founders: Agent[];
  advisors: Agent[];
  reviews: Review[];
};

export function AgentCard({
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
  const [open, setOpen] = useState(false);
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const outerClip = useG3ClipPath(outerRef, 14);
  const innerClip = useG3ClipPath(innerRef, 13);
  const photoClip = useG3ClipPath(photoRef, 10);
  const firstName = agent.name.split(" ")[0];
  const waHref = whatsappLink(`Hi ${firstName}, I found you on the Housus website.`, agent.phone);

  return (
    <>
      <div
        ref={outerRef}
        style={outerClip ? { clipPath: outerClip } : undefined}
        className={`group h-full bg-line p-px transition-colors duration-300 hover:bg-oxblood/50 ${
          outerClip ? "" : "rounded-lg"
        }`}
      >
        <article
          ref={innerRef}
          style={innerClip ? { clipPath: innerClip } : undefined}
          className={`flex h-full flex-col justify-between overflow-hidden ${
            innerClip ? "" : "rounded-[7px]"
          } ${surface === "white" ? "bg-surface" : "bg-alabaster"}`}
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex w-full flex-1 cursor-pointer flex-col justify-start text-left"
          >
            <div className="w-full border-b border-line p-2">
              <div
                ref={photoRef}
                className={`relative aspect-[4/3] overflow-hidden bg-surface ${photoClip ? "" : "rounded-md"}`}
                style={{
                  ...(agent.photoBg ? { backgroundColor: agent.photoBg } : {}),
                  ...(photoClip ? { clipPath: photoClip } : {}),
                }}
              >
                <AgentPhoto
                  src={agent.photo}
                  alt={`${agent.name} — ${agent.role}`}
                  fill
                  skipWhiten={cover}
                  placeholder={typeof agent.photo === "string" ? undefined : "blur"}
                  quality={cover ? 95 : 85}
                  sizes={
                    cover
                      ? "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 94vw"
                      : "(min-width: 1536px) 18vw, (min-width: 1024px) 23vw, (min-width: 640px) 46vw, 94vw"
                  }
                  className={`transition-transform duration-500 group-hover:scale-[1.03] ${
                    cover
                      ? agent.name === "Melvin Teh"
                        ? "object-cover object-[center_12%]"
                        : "object-cover object-[center_20%]"
                      : "object-contain object-bottom"
                  }`}
                />
              </div>
            </div>

            <div className="w-full p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="min-w-0 font-serif text-xl leading-tight text-ink lg:text-2xl">{agent.name}</h3>
                {reviews.length > 0 && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Stars rating={agent.rating ?? 5} size="h-3 w-3" />
                    <span className="text-xs font-medium text-muted">
                      {(agent.rating ?? 5).toFixed(1)}
                    </span>
                  </div>
                )}
              </div>
              {cover && <p className="mt-1 text-sm text-muted">{agent.role}</p>}
            </div>
          </button>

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
      </div>

      <AgentReviews agent={agent} reviews={reviews} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function AgentsRoster({ founders, advisors, reviews }: Props) {
  const [query, setQuery] = useState("");
  const reduce = useReducedMotion();
  const searchOuterRef = useRef<HTMLDivElement>(null);
  const searchInnerRef = useRef<HTMLInputElement>(null);
  const searchOuterClip = useG3ClipPath(searchOuterRef, 12);
  const searchInnerClip = useG3ClipPath(searchInnerRef, 11);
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

          <div
            ref={searchOuterRef}
            style={searchOuterClip ? { clipPath: searchOuterClip } : undefined}
            className={`relative w-full shrink-0 bg-line p-px transition-colors duration-200 focus-within:bg-accent sm:w-72 ${
              searchOuterClip ? "" : "rounded-md"
            }`}
          >
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              ref={searchInnerRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find an agent by name…"
              aria-label="Find an agent by name"
              style={searchInnerClip ? { clipPath: searchInnerClip } : undefined}
              className={`h-9 w-full bg-surface pl-10 pr-9 text-[15px] text-ink outline-none ${
                searchInnerClip ? "" : "rounded-[5px]"
              }`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 z-[1] -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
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
