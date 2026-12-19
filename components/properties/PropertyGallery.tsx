"use client";

import Image from "next/image";
import type { PropertyImage } from "@/data/properties";
import { useCallback, useEffect, useState, useRef } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { HeroEntrancePhoto, HeroEntranceText } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";

const SLIDE_MS = 5000; // each photo stays on screen for 5 seconds
const RESUME_MS = 60000; // after the photo viewer is closed, the slideshow stays paused for 60 s

type Props = {
  name: string;
  subtitle: string;
  images: PropertyImage[];
  moreImages?: PropertyImage[]; // extra photos (facility and show unit photos), shown after the hero photos in the slideshow and the viewer
  viewerOnlyImages?: PropertyImage[]; // extra photos shown in the "View all photos" viewer, but excluded from the hero slideshow rotation
};

// Full-screen photo hero for a development page. The big photo cross-fades every 5 seconds.
// The slideshow cycles through `images` + `moreImages`. The "View all photos" viewer shows those
// plus any `viewerOnlyImages`. On the right, up to 3 boxes show the next photos; the last box says
// "View all photos" and opens a full-screen viewer with left/right arrows. Every photo in the viewer
// sits in the same 16:10 frame.
export function PropertyGallery({ name, subtitle, images, moreImages = [], viewerOnlyImages = [] }: Props) {
  const imageKey = (i: PropertyImage) => {
    const raw = typeof i === "string" ? i : i.src;
    const file = raw.split("?")[0].split("/").pop() ?? raw;
    // Strip Next.js content hash (e.g. name.a1b2c3d4.jpg) and extension so Supabase URLs and StaticImageData match
    return file.replace(/(\.[a-f0-9]{6,})?\.[a-z0-9]+$/i, "").toLowerCase();
  };
  const seen = new Set(images.map(imageKey));
  const dedupe = (list: PropertyImage[]) =>
    list.filter((i) => {
      const k = imageKey(i);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  const all = [...images, ...dedupe(moreImages)];
  const viewerImages = [...all, ...dedupe(viewerOnlyImages)];
  const total = all.length;
  const viewerTotal = viewerImages.length;
  const at = (i: number) => ((i % total) + total) % total;
  const [slide, setSlide] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null); // index of the photo open in the viewer, or null when closed
  const [pausedAt, setPausedAt] = useState<number | null>(null);

  const openViewer = (i: number) => {
    setViewer(i);
    setPausedAt(Date.now());
  };
  const closeViewer = () => {
    if (viewer !== null && viewer < total) setSlide(viewer);
    setViewer(null);
    setPausedAt(Date.now());
  };
  const stepViewer = (d: number) => setViewer((v) => (v === null ? v : (v + d + viewerTotal) % viewerTotal));

  // Auto-play every 5 seconds (not for visitors who prefer reduced motion). Paused while the viewer is open,
  // and for 60 seconds after it closes.
  useEffect(() => {
    if (total < 2 || viewer !== null) return;
    if (pausedAt !== null) {
      const t = setTimeout(() => setPausedAt(null), RESUME_MS);
      return () => clearTimeout(t);
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setSlide((s) => (s + 1) % total), SLIDE_MS);
    return () => clearTimeout(t);
  }, [total, slide, pausedAt, viewer]);

  // Photo viewer: arrow keys and Escape, and the page behind it does not scroll.
  useEffect(() => {
    if (viewer === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft") stepViewer(-1);
      if (e.key === "ArrowRight") stepViewer(1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer]);

  // The boxes on the right show the next photos after the one on the big screen (falling back to viewer-only gallery photos if there are fewer than 4 rotating photos).
  const boxCount = viewerTotal > 1 ? Math.min(3, viewerTotal - 1) : 0;
  const boxes = Array.from({ length: boxCount }, (_, k) => k + 1);
  // Only the photo on screen, the one before it (still fading out) and the next one (preloading) are
  // mounted, so a page with 60 photos does not load all 60 at once.
  const near = (center: number) => (total === 0 ? [] : Array.from(new Set([at(center - 1), at(center), at(center + 1)])));

  const renderThumbBoxes = (mobile: boolean) =>
    boxes.map((k) => {
      const isLast = k === boxCount;
      const fromHero = k < total;
      const targetIndex = isLast ? slide : fromHero ? at(slide + k) : k;
      return (
        <button
          key={k}
          onClick={() => openViewer(targetIndex)}
          aria-label={isLast ? "View all photos" : `Open photo ${targetIndex + 1}`}
          className="group relative aspect-square w-full overflow-hidden rounded-lg border border-white/40 bg-ink/40"
        >
          {fromHero ? (
            near(slide + k).map((i) => (
              <Image
                key={i}
                src={all[i]}
                alt=""
                fill
                quality={85}
                sizes={mobile ? "33vw" : "640px"}
                className={cn(
                  "object-cover transition-all duration-1000 group-hover:scale-105",
                  i === at(slide + k) ? "opacity-100" : "opacity-0",
                )}
              />
            ))
          ) : (
            <Image
              src={viewerImages[k]}
              alt=""
              fill
              quality={85}
              sizes={mobile ? "33vw" : "640px"}
              className="object-cover transition-all duration-1000 group-hover:scale-105"
            />
          )}
          {isLast && (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/55 px-2 text-center text-xs font-medium transition-colors group-hover:bg-black/65 lg:gap-2 lg:text-sm">
              <Images className="h-4 w-4 lg:h-5 lg:w-5" />
              <span className="lg:hidden">View all</span>
              <span className="hidden lg:inline">View all photos</span>
            </span>
          )}
        </button>
      );
    });

  const renderMainPhotos = (sizes: string) =>
    total === 0 ? (
      <div className="flex h-full w-full items-center justify-center bg-ink text-xs uppercase tracking-[0.2em] text-white/40">
        Photos coming soon
      </div>
    ) : (
      near(slide).map((i) => (
        <Image
          key={i}
          src={all[i]}
          alt={i === 0 ? name : ""}
          fill
          priority={i === 0}
          placeholder={typeof all[i] === "string" ? undefined : "blur"}
          quality={85}
          sizes={sizes}
          className={cn("object-cover transition-opacity duration-1000", i === slide ? "opacity-100" : "opacity-0")}
        />
      ))
    );

  return (
    <section className="relative w-full overflow-hidden bg-ink text-white lg:h-[100svh] lg:min-h-[560px]">
      {/* Mobile hero: framed main photo card, 3-card thumbnail row ("View all" on 3rd), then title */}
      <div className="container-site pb-8 pt-20 lg:hidden">
        <button
          type="button"
          onClick={() => total > 0 && openViewer(slide)}
          aria-label={total > 0 ? `Open ${name} photo ${slide + 1}` : name}
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/25 bg-ink/40 sm:aspect-[16/10]"
        >
          {renderMainPhotos("(max-width: 1023px) 94vw, 100vw")}
        </button>

        {boxCount > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {renderThumbBoxes(true)}
          </div>
        )}

        <HeroEntranceText className="mt-5">
          <p className="font-serif text-4xl leading-[1.04] sm:text-5xl">{name}</p>
          <p className="mt-2.5 text-sm text-white/85 sm:text-base">{subtitle}</p>
        </HeroEntranceText>
      </div>

      {/* Desktop: full-screen cross-fading photo hero */}
      <div className="hidden lg:block">
        <HeroEntrancePhoto>
          {renderMainPhotos("100vw")}
        </HeroEntrancePhoto>

        {/* Darken top (for the menu bar) and bottom (for the title) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black via-black/80 to-transparent" />
      </div>

      {/* Right-hand column: next photos, last box opens the viewer (desktop) */}
      {boxCount > 0 && (
        <div className="absolute bottom-24 right-10 z-10 hidden w-[min(13vw,260px,calc((100svh-14rem)/3))] flex-col gap-3 lg:flex">
          {renderThumbBoxes(false)}
        </div>
      )}

      {/* Title bottom-left (desktop) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden lg:block">
        <div className="container-site pb-14">
          <HeroEntranceText className="max-w-4xl">
            <h1 className="text-[clamp(64px,6vw,104px)] leading-[1.02]">{name}</h1>
            <p className="mt-3 text-lg text-white/85">{subtitle}</p>
          </HeroEntranceText>
        </div>
      </div>

      {/* Full-screen photo viewer */}
      {viewer !== null && (
        <div className="fixed inset-0 z-[200] bg-black/95" role="dialog" aria-modal="true" aria-label="Photo viewer">
          <button
            onClick={closeViewer}
            aria-label="Close photo viewer"
            className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/50 bg-black/40 hover:bg-surface hover:text-ink lg:right-8 lg:top-6"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Every photo is cropped to fill the same 16:10 frame, so they all show at the same size */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative aspect-[16/10] w-[min(88vw,calc((100svh-9rem)*1.6))] overflow-hidden rounded-md">
              <Image
                key={viewer}
                src={viewerImages[viewer]}
                alt={`${name} photo ${viewer + 1}`}
                fill
                placeholder={typeof viewerImages[viewer] === "string" ? undefined : "blur"}
                quality={85}
                sizes="90vw"
                className="object-cover"
              />
            </div>
          </div>

          {viewerTotal > 1 && (
            <>
              <button
                onClick={() => stepViewer(-1)}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/40 hover:bg-surface hover:text-ink lg:left-8 lg:h-14 lg:w-14"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                onClick={() => stepViewer(1)}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/40 hover:bg-surface hover:text-ink lg:right-8 lg:h-14 lg:w-14"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <p className="absolute inset-x-0 bottom-5 text-center text-sm tabular-nums">
            {String(viewer + 1).padStart(2, "0")} <span className="text-white/50">/ {String(viewerTotal).padStart(2, "0")}</span>
          </p>
        </div>
      )}
    </section>
  );
}

type Facility = { name: string; image: PropertyImage };
type FacilityGroup = { name: string; images: PropertyImage[] };

function groupFacilities(facilities: Facility[]): FacilityGroup[] {
  const groups: FacilityGroup[] = [];
  for (const f of facilities) {
    const g = groups.find((x) => x.name === f.name);
    if (g) g.images.push(f.image);
    else groups.push({ name: f.name, images: [f.image] });
  }
  return groups;
}

// Full-screen slideshow of one facility type. Every photo sits in the same 16:10 frame,
// cropped to fill it, so the photos are all the same size. Arrows / arrow keys move, Esc or X closes.
export function FacilityLightbox({ group, start, onClose, contain, names }: { group: FacilityGroup; start: number; onClose: () => void; contain?: boolean; names?: string[] }) {
  const [slide, setSlide] = useState(start);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const n = group.images.length;
  const downX = useRef<number | null>(null);
  const lastTap = useRef<number>(0);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const panRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [slide]);

  // Swipe (finger or mouse drag): left shows the next picture, right the previous one.
  const swipeEnd = (x: number) => {
    const moved = downX.current === null ? 0 : x - downX.current;
    downX.current = null;
    if (zoom === 1 && n > 1 && Math.abs(moved) > 40) setSlide((s) => (s + (moved < 0 ? 1 : -1) + n) % n);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setSlide((s) => (s - 1 + n) % n);
      if (e.key === "ArrowRight") setSlide((s) => (s + 1) % n);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [n, onClose]);

  const arrow =
    "absolute top-1/2 z-10 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/20 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-surface hover:text-ink";

  return (
    <div role="dialog" aria-modal="true" aria-label={`${group.name} photos`} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 text-white" onClick={onClose}>
      <div
        className={cn(
          "relative aspect-[16/10] w-[min(88vw,calc((100svh-9rem)*1.6))] overflow-hidden rounded-md",
          contain && "bg-white",
          contain ? "touch-none select-none" : "touch-pan-y select-none",
        )}
        onClick={(e) => {
          e.stopPropagation();
          if (!contain) return;
          const now = Date.now();
          if (now - lastTap.current < 280) {
            if (zoom > 1) {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            } else {
              setZoom(2.5);
            }
            lastTap.current = 0;
          } else {
            lastTap.current = now;
          }
        }}
        onTouchStart={(e) => {
          if (!contain) return;
          if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchRef.current = { dist: Math.hypot(dx, dy), zoom };
            panRef.current = null;
          } else if (e.touches.length === 1 && zoom > 1) {
            panRef.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
              panX: pan.x,
              panY: pan.y,
            };
          }
        }}
        onTouchMove={(e) => {
          if (!contain) return;
          if (e.touches.length === 2 && pinchRef.current) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const nextZoom = Math.min(4, Math.max(1, pinchRef.current.zoom * (Math.hypot(dx, dy) / pinchRef.current.dist)));
            setZoom(nextZoom);
            if (nextZoom === 1) setPan({ x: 0, y: 0 });
          } else if (e.touches.length === 1 && zoom > 1 && panRef.current) {
            e.preventDefault();
            setPan({
              x: panRef.current.panX + (e.touches[0].clientX - panRef.current.x),
              y: panRef.current.panY + (e.touches[0].clientY - panRef.current.y),
            });
          }
        }}
        onTouchEnd={(e) => {
          if (e.touches.length < 2) pinchRef.current = null;
          if (e.touches.length === 0) panRef.current = null;
        }}
        onPointerDown={(e) => {
          if (contain && zoom > 1) return;
          downX.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (contain && zoom > 1) return;
          swipeEnd(e.clientX);
        }}
        onPointerCancel={() => { downX.current = null; }}
      >
        <div
          className="relative h-full w-full transition-transform duration-75 ease-out"
          style={contain ? { transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` } : undefined}
        >
          <Image
            key={slide}
            src={group.images[slide]}
            alt={names?.[slide] ?? `${group.name}, photo ${slide + 1}`}
            draggable={false}
            fill
            placeholder={typeof group.images[slide] === "string" ? undefined : "blur"}
            quality={contain ? 95 : 85}
            sizes="90vw"
            className={contain ? "object-contain" : "object-cover"}
          />
        </div>
        {names && <p className="absolute left-3 top-3 rounded-full bg-ink px-3 py-1 text-sm text-white">{names[slide]}</p>}
      </div>
      <p className="absolute left-4 top-4 text-sm sm:left-8 sm:top-6">
        {group.name} · {slide + 1} / {n}
      </p>
      <button onClick={onClose} aria-label="Close" className="absolute right-4 top-3 flex h-10 w-10 items-center justify-center rounded-full text-2xl hover:bg-surface/10 sm:right-8 sm:top-4">
        ×
      </button>
      {n > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); setSlide((s) => (s - 1 + n) % n); }} aria-label="Previous photo" className={cn(arrow, "left-4 lg:left-8")}>
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); setSlide((s) => (s + 1) % n); }} aria-label="Next photo" className={cn(arrow, "right-4 lg:right-8")}>
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}
    </div>
  );
}

const thumb = "relative block aspect-[16/10] w-full overflow-hidden rounded-md";

// Facilities, row version. A facility type with 2 or more photos gets its own row: the first two photos,
// and the third tile shows the third photo darkened with "View all N", which opens the slideshow.
// Facility types with only 1 photo are packed 3 to a row, each tile with its own name above it, so a
// single photo does not take up a whole row. A packed row sits where its first facility would have been.
type FacilityRow = { kind: "own"; g: number } | { kind: "packed"; gs: number[] };

function facilityRows(groups: FacilityGroup[]): FacilityRow[] {
  const rows: FacilityRow[] = [];
  let packed: { kind: "packed"; gs: number[] } | null = null;
  groups.forEach((g, gi) => {
    if (g.images.length > 1) {
      rows.push({ kind: "own", g: gi });
      return;
    }
    // Neighbouring packed rows share one grid, so phones (2 per row) have no gaps
    if (!packed || (packed.gs.length % 3 === 0 && rows[rows.length - 1] !== packed)) {
      packed = { kind: "packed", gs: [] };
      rows.push(packed);
    }
    packed.gs.push(gi);
  });
  return rows;
}

export function FacilityRows({ facilities }: { facilities: Facility[] }) {
  const groups = groupFacilities(facilities);
  const [open, setOpen] = useState<{ g: number; start: number } | null>(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <div className="space-y-8">
        {facilityRows(groups).map((row) => {
          if (row.kind === "packed") {
            return (
              <div key={row.gs.map((gi) => groups[gi].name).join("|")} className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-4">
                {row.gs.map((gi) => (
                  <div key={groups[gi].name}>
                    <p className="mb-3 font-medium">{groups[gi].name}</p>
                    <button onClick={() => setOpen({ g: gi, start: 0 })} className={cn(thumb, "group")} aria-label={`${groups[gi].name}, photo 1`}>
                      <Image src={groups[gi].images[0]} alt="" fill placeholder={typeof groups[gi].images[0] === "string" ? undefined : "blur"} sizes="(min-width: 640px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    </button>
                  </div>
                ))}
              </div>
            );
          }
          const gi = row.g;
          const g = groups[gi];
          const extra = g.images.length > 3;
          return (
            <div key={g.name}>
              <p className="mb-3 font-medium">
                {g.name} <span className="font-normal text-ink/50">· {g.images.length} {g.images.length === 1 ? "photo" : "photos"}</span>
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                {g.images.slice(0, 3).map((img, k) => (
                  <button key={k} onClick={() => setOpen({ g: gi, start: k })} className={cn(thumb, "group", k === 2 && "hidden sm:block")} aria-label={k === 2 && extra ? `View all ${g.images.length} ${g.name} photos` : `${g.name}, photo ${k + 1}`}>
                    {/* Phones show 2 photos, so "View all" sits on the second */}
                    {k === 1 && g.images.length > 2 && (
                      <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 text-sm font-medium text-white sm:hidden">
                        View all {g.images.length}
                      </span>
                    )}
                    <Image src={img} alt="" fill placeholder={typeof img === "string" ? undefined : "blur"} sizes="(min-width: 640px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    {k === 2 && extra && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-medium text-white sm:text-base">
                        View all {g.images.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {open !== null && <FacilityLightbox group={groups[open.g]} start={open.start} onClose={close} />}
    </>
  );
}

// Facilities, cover version: one cover photo per facility type; clicking it opens the slideshow.
export function FacilityGallery({ facilities }: { facilities: Facility[] }) {
  const groups = groupFacilities(facilities);
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {groups.map((g, gi) => (
          <button key={g.name} onClick={() => setOpen(gi)} className="group text-left">
            <span className={thumb}>
              <Image src={g.images[0]} alt={g.name} fill placeholder={typeof g.images[0] === "string" ? undefined : "blur"} sizes="(min-width: 768px) 30vw, 45vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
            </span>
            <p className="mt-2 text-sm font-medium">
              {g.name}
              {g.images.length > 1 && <span className="font-normal text-ink/60"> · {g.images.length} photos</span>}
            </p>
          </button>
        ))}
      </div>
      {open !== null && <FacilityLightbox group={groups[open]} start={0} onClose={close} />}
    </>
  );
}
