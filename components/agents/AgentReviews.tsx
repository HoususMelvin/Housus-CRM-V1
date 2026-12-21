"use client";

import { useEffect, useRef } from "react";
import { AgentPhoto } from "@/components/agents/AgentPhoto";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Star, X } from "lucide-react";
import type { PublicAgent as Agent } from "@/lib/public-data";
import type { Review } from "@/data/reviews";
import { whatsappLink } from "@/lib/utils";
import { useG3ClipPath } from "@/lib/g3";
import { G3Border, G3Clip } from "@/components/ui/G3";

export function Stars({ rating = 5, size = "h-3.5 w-3.5" }: { rating?: number; size?: string }) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${size} ${i < filled ? "fill-amber-400 text-amber-400" : "text-line"}`}
        />
      ))}
    </span>
  );
}

const ease = [0.22, 1, 0.36, 1] as const;

// Pop-up modal opened when clicking an agent card: shows the agent's photo, REN number (if any),
// email, WhatsApp CTA, and Google reviews.
export function AgentReviews({
  agent,
  reviews,
  open,
  onClose,
}: {
  agent: Agent;
  reviews: Review[];
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const dialogRef = useRef<HTMLDivElement>(null);
  const dialogClip = useG3ClipPath(dialogRef, 24, open);
  const firstName = agent.name.split(" ")[0];
  const waHref = whatsappLink(`Hi ${firstName}, I found you on the Housus website.`, agent.phone);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Profile and reviews for ${agent.name}`}
            style={dialogClip ? { clipPath: dialogClip } : undefined}
            className={`relative grid h-[88vh] w-full grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-paper shadow-2xl lg:h-[min(62vh,630px)] lg:max-w-[980px] lg:grid-cols-[3fr_7fr] lg:grid-rows-1 ${
              dialogClip ? "" : "rounded-2xl"
            }`}
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.45, ease }}
          >
            {/* Left 30%: the agent, framed on Ink */}
            <motion.div
              className="flex items-center gap-4 bg-ink p-5 text-paper lg:flex-col lg:items-stretch lg:gap-0 lg:p-6"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, ease, delay: 0.1 }}
            >
              <G3Clip radius={14} className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-surface lg:w-full">
                <AgentPhoto
                  src={agent.photo}
                  alt={agent.name}
                  fill
                  skipWhiten={["melvin teh", "christine cheng", "jonathan cheng"].includes(agent.name.toLowerCase())}
                  sizes="(min-width: 1024px) 260px, 80px"
                  className="object-cover object-[center_25%]"
                />
              </G3Clip>
              <div className="min-w-0 lg:mt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-taupe">{agent.role}</p>
                <h3 className="mt-1 text-2xl leading-tight lg:text-[28px]">{agent.name}</h3>
                {agent.ren && (
                  <p className="mt-1.5 text-xs font-medium tracking-wide text-taupe">{agent.ren}</p>
                )}
                {agent.email && (
                  <p className="mt-1 truncate text-xs text-paper/75">{agent.email}</p>
                )}
                {reviews.length > 0 && (
                  <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-sm text-paper/70">
                    <span className="font-serif text-xl leading-none text-paper">
                      {(agent.rating ?? 5).toFixed(1)}
                    </span>
                    <Stars rating={agent.rating ?? 5} />
                    <span>· {reviews.length} on Google</span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Right 70%: the reviews, as quotes */}
            <div className="relative flex min-h-0 flex-col">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 pt-6 sm:px-10 lg:pt-9">
                <div className="pr-10">
                  <p className="eyebrow">Client reviews</p>
                  <h4 className="mt-2 text-2xl lg:text-3xl">What clients say about {firstName}</h4>
                </div>

                {reviews.length > 0 ? (
                  <div className="mt-8 gap-10 sm:columns-2">
                    {reviews.map((r, i) => (
                      <motion.figure
                        key={r.name}
                        className="mb-8 break-inside-avoid"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease, delay: 0.2 + i * 0.07 }}
                      >
                        <span aria-hidden className="block font-serif text-5xl leading-[0.6] text-taupe">&ldquo;</span>
                        <blockquote className="mt-2 text-[15px] leading-relaxed text-ink/85">{r.text}</blockquote>
                        <figcaption className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                          <span className="text-sm font-medium capitalize">{r.name}</span>
                          <Stars size="h-3 w-3" />
                        </figcaption>
                      </motion.figure>
                    ))}
                  </div>
                ) : (
                  <G3Border radius={16} fallbackClassName="rounded-xl" className="mt-8" innerClassName="bg-surface p-6">
                    <p className="text-sm text-muted">No Google reviews listed yet for {firstName}.</p>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#2E0F10] px-5 py-2.5 text-sm font-medium text-[#E8DED2] transition hover:bg-ink"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden />
                      <span>Message {firstName} on WhatsApp</span>
                    </a>
                  </G3Border>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
