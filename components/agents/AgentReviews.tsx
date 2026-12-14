"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Star, X } from "lucide-react";
import type { PublicAgent as Agent } from "@/lib/public-data";
import type { Review } from "@/data/reviews";

function Stars({ size = "h-3.5 w-3.5" }: { size?: string }) {
  return (
    <span className="flex gap-0.5" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`${size} fill-amber-400 text-amber-400`} />
      ))}
    </span>
  );
}

const ease = [0.22, 1, 0.36, 1] as const;

// Star line on the agent card. "Read" opens a pop-up laid out like the properties map view:
// a top bar, the reviews in two columns on the left, and the agent's photo panel on the right.
export function AgentReviews({ agent, reviews }: { agent: Agent; reviews: Review[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (reviews.length === 0) return null;
  const count = `${reviews.length} Google review${reviews.length > 1 ? "s" : ""}`;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-3 flex items-center gap-2 text-sm text-muted hover:text-ink">
        <Stars />
        <span>{count}</span>
        <span className="underline">Read</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setOpen(false)} />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Reviews for ${agent.name}`}
              className="relative grid h-[88vh] w-full grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-2xl bg-paper shadow-2xl lg:h-[min(62vh,630px)] lg:max-w-[980px] lg:grid-cols-[3fr_7fr] lg:grid-rows-1"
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
                <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-lg lg:w-full">
                  <Image src={agent.photo} alt={agent.name} fill sizes="(min-width: 1024px) 260px, 80px" className="object-cover object-[center_25%]" />
                </div>
                <div className="min-w-0 lg:mt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-taupe">{agent.role}</p>
                  <h3 className="mt-1 text-2xl leading-tight lg:text-[28px]">{agent.name}</h3>
                  <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-sm text-paper/70">
                    <span className="font-serif text-xl leading-none text-paper">5.0</span>
                    <Stars />
                    <span>· {reviews.length} on Google</span>
                  </div>
                </div>
              </motion.div>

              {/* Right 70%: the reviews, as quotes */}
              <div className="relative min-h-0 overflow-y-auto px-6 pb-8 pt-6 sm:px-10 lg:pt-9">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/5 hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
                <p className="eyebrow">Client reviews</p>
                <h4 className="mt-2 text-2xl lg:text-3xl">What clients say about {agent.name.split(" ")[0]}</h4>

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
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
