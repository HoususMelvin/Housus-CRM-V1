"use client";

import { useRef } from "react";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import { Belt, type BeltHandle } from "@/components/ui/Belt";
import { Reveal } from "@/components/ui/Reveal";
import { G3Border } from "@/components/ui/G3";
import { reviews as staticReviews, type Review } from "@/data/reviews";

function GoogleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function StarRating({ count = 5, size = "h-4 w-4" }: { count?: number; size?: string }) {
  return (
    <div className="flex items-center gap-1" role="img" aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${size} ${i < count ? "fill-amber-400 text-amber-400" : "fill-line text-line"}`}
        />
      ))}
    </div>
  );
}

export function Testimonials({ reviews = staticReviews }: { reviews?: Review[] }) {
  const belt = useRef<BeltHandle>(null);

  return (
    <section className="section overflow-hidden bg-white">
      <div className="container-site">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Client stories</p>
            <h2 className="mt-3 text-3xl leading-tight lg:text-[44px] 2xl:text-[52px]">What our clients say about us</h2>
            <p className="mt-3 max-w-xl text-base text-muted sm:text-lg">
              Real reviews from our clients on Google.
            </p>
          </div>

          {/* Google Reviews Trust Badge & Arrows */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <G3Border radius={20} innerClassName="flex items-center gap-3.5 bg-paper px-4 py-3 sm:px-5">
              <GoogleIcon className="h-6 w-6 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-serif text-2xl font-normal leading-none text-ink">5.0</span>
                  <StarRating count={5} size="h-3.5 w-3.5" />
                </div>
                <span className="mt-0.5 block text-xs text-muted">21 reviews on Google</span>
              </div>
            </G3Border>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => belt.current?.step(-1)}
                aria-label="Previous review"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-200 hover:border-ink hover:bg-surface"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => belt.current?.step(1)}
                aria-label="Next review"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors duration-200 hover:border-ink hover:bg-surface"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Google-style review cards on the shared conveyor belt. The arrows sit in the header above. */}
      <Belt
        ref={belt}
        className="mt-12 sm:mt-16"
        count={reviews.length}
        fade="from-white"
        arrows="none"
        renderItem={(i, isCopy) => {
          const rev = reviews[i];
          return (
          <G3Border
            radius={20}
            className="w-[320px] shrink-0 transition-colors duration-300 hover:bg-accent/40 sm:w-[380px] lg:w-[410px]"
            innerClassName="flex flex-col justify-between bg-paper p-6 sm:p-7"
          >
            <figure aria-hidden={isCopy}>
              <div>
                {/* Reviewer Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-sm font-medium text-accent-dark">
                      {rev.initials}
                    </span>
                    <span className="block text-base font-medium text-ink">{rev.name}</span>
                  </div>
                  <GoogleIcon className="h-5 w-5 shrink-0 opacity-90" />
                </div>

                {/* Rating Stars */}
                <div className="mt-4">
                  <StarRating count={5} size="h-4 w-4" />
                </div>

                {/* Review Quote */}
                <blockquote className="mt-4 line-clamp-[8] text-[15px] leading-relaxed text-ink/80 sm:text-base">
                  &ldquo;{rev.text}&rdquo;
                </blockquote>
              </div>
            </figure>
          </G3Border>
          );
        }}
      />
    </section>
  );
}
