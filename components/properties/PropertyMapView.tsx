"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Property } from "@/data/properties";
import { regionBounds, regionOf, regionShape, type Region } from "@/data/regions";
import { cn, formatPropertyTitle } from "@/lib/utils";

// Mapbox street map of Kuala Lumpur with one pin per listing (pins use each property's lngLat).
// The look comes from MAP_STYLE: swap it for a custom Mapbox Studio style URL to restyle the map.
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const MAP_STYLE = "mapbox://styles/mapbox/streets-v12";

const FIT_PADDING = { top: 160, bottom: 240, left: 80, right: 80 };

// C-W-64: outlines the chosen region along its real borders (roads and rivers).
// The rest of the map stays fully visible so people can see what is around (a wash over the surroundings was dropped on 2 Dec).
// C-W-91: the pins of the listings that match the filters turn oxblood and sit on top (Melvin, 4 Dec).
// With a filter on, the pins of listings that do not match are hidden (Aariz, 4 Dec).
function showRegion(m: import("mapbox-gl").Map, root: HTMLElement | null, region: Region | null, list: Property[], lit: Set<string> | null) {
  const data = { type: "FeatureCollection" as const, features: region ? [regionShape(region)] : [] };
  (m.getSource("region") as import("mapbox-gl").GeoJSONSource | undefined)?.setData(data as Parameters<import("mapbox-gl").GeoJSONSource["setData"]>[0]);
  for (const p of list) {
    const el = root?.querySelector<HTMLElement>(`[data-slug="${p.slug}"]`);
    if (!el) continue;
    const on = lit ? lit.has(p.slug) : !!region && regionOf(p.lngLat) === region;
    const highlight = on || (!lit && !region);
    // The marker's outer box is the element Mapbox positions, so z-index lifts a lit pin above overlapping ones.
    el.style.zIndex = on ? "1" : "";
    el.style.display = lit && !on ? "none" : "";
    el.classList.toggle("bg-oxblood", highlight);
    el.classList.toggle("bg-ink", !highlight);
  }
}

// C-W-62: a classic map pin (teardrop with a white centre), used on the property page Location map.
function pinSvg(color: string, width: number) {
  return `<svg width="${width}" height="${(width * 4) / 3}" viewBox="0 0 24 32" aria-hidden="true" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20C24 5.4 18.6 0 12 0z" fill="${color}"/><circle cx="12" cy="12" r="4.5" fill="#fff"/></svg>`;
}
const HOME_PIN = "#D93025"; // red: the development
const NEARBY_PIN = "#1A73E8"; // blue: places around it

// Moves the map so the whole region sits in the middle, or back to every listing when no region is picked.
function moveToRegion(m: import("mapbox-gl").Map, region: Region | null, list: Property[], padding: number | typeof FIT_PADDING, duration: number) {
  if (region) {
    m.fitBounds(regionBounds(region), { padding, duration });
    return;
  }
  if (list.length === 0) return;
  const lngs = list.map((p) => p.lngLat[0]);
  const lats = list.map((p) => p.lngLat[1]);
  m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding, maxZoom: 14, duration });
}

// Property names that would overlap at the current zoom are hidden and replaced by one "N properties" bubble.
// Tapping the bubble zooms in until the names fit apart. Regrouped after every zoom and every filter change.
// The bubble is oxblood when at least one property inside it is oxblood (matches the filters).
// Nearby pins within PIN_GAP px merge into a pill (e.g. "Pavilion Square · 2" or "Damansara Heights · 2").
// Clicking/hovering the pill zooms in if spread out, or reveals links to each co-located property.
type Pin = { slug: string; name: string; area: string; lngLat: [number, number]; el: HTMLElement };
const PIN_GAP = 24; // px between pin centres before they merge into a group pill
function groupLabel(group: Pin[]): string {
  const words = group.map((pin) => pin.name.split(" "));
  const shared: string[] = [];
  for (let i = 0; i < words[0].length; i++) {
    if (words.every((w) => w[i] === words[0][i])) shared.push(words[0][i]);
    else break;
  }
  if (shared.length >= 2) return `${shared.join(" ")} · ${group.length}`;
  const areas = new Set(group.map((pin) => pin.area));
  if (areas.size === 1) return `${group[0].area} · ${group.length}`;
  return `${group.length} properties`;
}
function groupOverlapping(m: import("mapbox-gl").Map, mapboxgl: typeof import("mapbox-gl").default, pins: Pin[], bubbles: import("mapbox-gl").Marker[]) {
  for (const b of bubbles.splice(0)) b.remove();
  pins = pins.filter((pin) => pin.el.style.display !== "none"); // pins hidden by the filters take no part
  const pts = pins.map((pin) => m.project(pin.lngLat));
  // Union-find: pins whose centres are within PIN_GAP px end up in one group.
  const parent = pins.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (let i = 0; i < pins.length; i++)
    for (let j = i + 1; j < pins.length; j++) {
      if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < PIN_GAP) parent[root(i)] = root(j);
    }
  const groups = new Map<number, Pin[]>();
  pins.forEach((pin, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), pin]));
  for (const g of Array.from(groups.values())) {
    const alone = g.length === 1;
    for (const pin of g) {
      pin.el.style.visibility = alone ? "" : "hidden";
      pin.el.style.pointerEvents = alone ? "" : "none";
    }
    if (alone) continue;
    const active = g.some((pin) => pin.el.classList.contains("bg-oxblood"));
    const wrap = document.createElement("div");
    wrap.className = "group relative hover:z-30 focus-within:z-30";
    wrap.style.zIndex = "2";
    wrap.dataset.groupSlugs = g.map((pin) => pin.slug).join(",");
    wrap.dataset.open = "false";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = groupLabel(g);
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", `${g.length} properties here: ${g.map((pin) => pin.name).join(", ")}`);
    btn.className = `whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium shadow-md ring-2 ring-paper transition-colors duration-150 hover:bg-ink hover:text-paper ${active ? "bg-oxblood text-paper" : "bg-ink text-paper"}`;

    // pb-2 lives inside menuWrap so there is zero hover gap between the pill and the property list.
    const menuWrap = document.createElement("div");
    menuWrap.className = "pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 pb-2 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-data-[open=true]:pointer-events-auto group-data-[open=true]:opacity-100";

    const menu = document.createElement("div");
    menu.className = "flex flex-col gap-1 rounded-lg bg-paper p-1.5 shadow-lg ring-1 ring-ink/15";
    for (const pin of g) {
      const link = document.createElement("a");
      link.href = `/properties/${pin.slug}`;
      link.textContent = pin.name;
      link.className = "whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-ink hover:text-paper";
      menu.append(link);
    }
    menuWrap.append(menu);

    const setOpen = (next: boolean) => {
      wrap.dataset.open = next ? "true" : "false";
      wrap.style.zIndex = next ? "30" : "2";
      btn.setAttribute("aria-expanded", String(next));
    };

    const bounds = new mapboxgl.LngLatBounds();
    g.forEach((pin) => bounds.extend(pin.lngLat));
    const sameSpot = g.every((pin) => pin.lngLat[0] === g[0].lngLat[0] && pin.lngLat[1] === g[0].lngLat[1]);

    wrap.addEventListener("mouseenter", () => {
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) setOpen(true);
    });
    wrap.addEventListener("mouseleave", () => {
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) setOpen(false);
    });

    btn.addEventListener("click", (e) => {
      const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (!canHover) {
        e.stopPropagation();
        setOpen(wrap.dataset.open !== "true");
        return;
      }
      if (!sameSpot && m.getZoom() < 16) m.fitBounds(bounds, { padding: 120, maxZoom: 17 });
      else setOpen(wrap.dataset.open !== "true");
    });

    wrap.append(menuWrap, btn);
    const lng = g.reduce((t, pin) => t + pin.lngLat[0], 0) / g.length;
    const lat = g.reduce((t, pin) => t + pin.lngLat[1], 0) / g.length;
    bubbles.push(new mapboxgl.Marker({ element: wrap }).setLngLat([lng, lat]).addTo(m));
  }
}

// C-W-91: room left at the map's edges so a pin's name tag is not cut off.
const EDGE = { x: 70, y: 30 };

// C-W-91: slides the map, without zooming, so it shows as many of the matching listings as possible, moving as little as it can.
// It tries every frame position whose left edge sits on one matching pin and top edge on another, keeps the ones that hold the most
// matching pins, then picks the one closest to where the map is now. A view that already holds the most does not move.
function panToLit(m: import("mapbox-gl").Map, list: Property[], lit: Set<string> | null) {
  if (!lit || lit.size === 0) return;
  const { clientWidth: w, clientHeight: h } = m.getContainer();
  const W = w - 2 * EDGE.x;
  const H = h - 2 * EDGE.y;
  if (W <= 0 || H <= 0) return;
  const pts = list.filter((p) => lit.has(p.slug)).map((p) => m.project(p.lngLat));
  let best = { count: 0, dist: Infinity, x: w / 2, y: h / 2 };
  for (const a of pts) {
    for (const b of pts) {
      const inside = pts.filter((q) => q.x >= a.x && q.x <= a.x + W && q.y >= b.y && q.y <= b.y + H);
      if (inside.length === 0) continue;
      const xs = inside.map((q) => q.x);
      const ys = inside.map((q) => q.y);
      // The centre that keeps all of these pins in frame and is nearest the current centre.
      const x = Math.min(Math.max(w / 2, Math.max(...xs) - W / 2), Math.min(...xs) + W / 2);
      const y = Math.min(Math.max(h / 2, Math.max(...ys) - H / 2), Math.min(...ys) + H / 2);
      const dist = Math.hypot(x - w / 2, y - h / 2);
      if (inside.length > best.count || (inside.length === best.count && dist < best.dist)) best = { count: inside.length, dist, x, y };
    }
  }
  if (best.dist > 1) m.easeTo({ center: m.unproject([best.x, best.y]), duration: 800 });
}

// C-W-91: one blue arrow (Aariz, 4 Dec: not oxblood, so it is not mistaken for a property label) per map edge that has matching listings beyond it, pointing towards them, with how many there are.
type Hint = { side: string; x: number; y: number; angle: number; count: number; center: [number, number] };
function offscreenHints(m: import("mapbox-gl").Map, list: Property[], lit: Set<string> | null): Hint[] {
  if (!lit) return [];
  const { clientWidth: w, clientHeight: h } = m.getContainer();
  const cx = w / 2;
  const cy = h / 2;
  const INSET = 28;
  const groups = new Map<string, { x: number; y: number; dx: number; dy: number; lng: number; lat: number }[]>();
  for (const p of list) {
    if (!lit.has(p.slug)) continue;
    const q = m.project(p.lngLat);
    if (q.x >= 0 && q.x <= w && q.y >= 0 && q.y <= h) continue;
    const dx = q.x - cx;
    const dy = q.y - cy;
    // Where the line from the map centre to the pin crosses the edge (pulled in a little so the arrow fits).
    const tx = dx ? (cx - INSET) / Math.abs(dx) : Infinity;
    const ty = dy ? (cy - INSET) / Math.abs(dy) : Infinity;
    const t = Math.min(tx, ty);
    const side = tx < ty ? (dx > 0 ? "right" : "left") : dy > 0 ? "bottom" : "top";
    const g = groups.get(side) ?? [];
    g.push({ x: cx + dx * t, y: cy + dy * t, dx, dy, lng: p.lngLat[0], lat: p.lngLat[1] });
    groups.set(side, g);
  }
  const avg = (g: { [k: string]: number }[], k: string) => g.reduce((s, v) => s + v[k], 0) / g.length;
  return Array.from(groups, ([side, g]) => ({
    side,
    x: Math.round(avg(g, "x")),
    y: Math.round(avg(g, "y")),
    angle: Math.round((Math.atan2(avg(g, "dy"), avg(g, "dx")) * 180) / Math.PI),
    count: g.length,
    center: [avg(g, "lng"), avg(g, "lat")] as [number, number],
  }));
}

type Props = {
  properties: Property[];
  /** Fills the page banner on /properties. */
  banner?: boolean;
  /** C-W-64: the region picked in the filter row. It is outlined, its pins turn oxblood, and the map moves to it. */
  region?: Region | null;
  /** C-W-91: slugs of the listings that match the filters; their pins turn oxblood. Null when no filter is on. */
  lit?: Set<string> | null;
  /** C-W-84: slug of the listing the mouse is over in the list; its pin turns Taupe and comes to the front. */
  hovered?: string | null;
  /** Size of the map box when not a banner. */
  className?: string;
  /** C-W-62: places around a development (property page Location map). Passing it turns the map into the property page map:
   * a red pin with an always-on name tag for the development, and blue pins whose name shows on hover or tap. */
  nearby?: { name: string; lngLat: [number, number] }[];
};

export function PropertyMapView({ properties, banner = false, region = null, lit = null, hovered = null, className = "h-[560px]", nearby }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("mapbox-gl").Map | null>(null);
  const regionRef = useRef<Region | null>(null);
  regionRef.current = region;
  const litRef = useRef<Set<string> | null>(null);
  litRef.current = lit;
  const prevRegion = useRef<Region | null>(region);
  const [hints, setHints] = useState<Hint[]>([]);
  const regroupRef = useRef<() => void>(() => {});

  // C-W-84: hovering a listing in the list highlights its pin: Taupe (#B8A897) with ink text and a white ring, on top of the other pins.
  // Inline styles, so they win over the white / oxblood classes and are simply removed when the mouse leaves.
  useEffect(() => {
    if (!hovered) return;
    const el = ref.current?.querySelector<HTMLElement>(`[data-slug="${hovered}"]`);
    if (!el) return;
    const before = { z: el.style.zIndex, vis: el.style.visibility };
    el.style.backgroundColor = "#B8A897"; // Taupe (Aariz, 4 Dec: not black)
    el.style.color = "#0B0909";
    el.style.boxShadow = "0 0 0 2px #EFE6DA, 0 4px 12px rgba(34,28,27,.35)";
    el.style.zIndex = "5";
    el.style.visibility = ""; // a pin merged into a group pill shows on its own while hovered
    const hiddenGroup = Array.from(ref.current?.querySelectorAll<HTMLElement>("[data-group-slugs]") ?? []).find((w) =>
      w.dataset.groupSlugs?.split(",").includes(hovered),
    );
    const groupBefore = hiddenGroup?.style.visibility ?? "";
    if (hiddenGroup) hiddenGroup.style.visibility = "hidden";
    return () => {
      el.style.backgroundColor = "";
      el.style.color = "";
      el.style.boxShadow = "";
      el.style.zIndex = before.z;
      el.style.visibility = before.vis;
      if (hiddenGroup) hiddenGroup.style.visibility = groupBefore;
    };
  }, [hovered]);

  useEffect(() => {
    if (!MAPBOX_TOKEN || !ref.current) return;
    let map: import("mapbox-gl").Map | undefined;
    let cancelled = false;
    let cleanupNearbyLock = () => {};
    import("mapbox-gl").then(({ default: mapboxgl }) => {
      if (cancelled || !ref.current) return;
      mapboxgl.accessToken = MAPBOX_TOKEN;
      const isDesktopPointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const useCooperativeGestures = Boolean(nearby) || (!banner && isDesktopPointer);
      const m = new mapboxgl.Map({
        container: ref.current,
        style: MAP_STYLE,
        center: [101.69, 3.148],
        zoom: 11,
        cooperativeGestures: useCooperativeGestures,
      });
      if (nearby) m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");

      // While zooming/panning a cooperative-gesture map (Cmd/Ctrl+scroll or 2-finger touch), stop the page from scrolling too.
      const container = ref.current;
      const onWheel = (e: WheelEvent) => {
        if (e.metaKey || e.ctrlKey) e.preventDefault();
      };
      const onTouchMove = (e: TouchEvent) => {
        if (e.touches.length >= 2) e.preventDefault();
      };
      if (useCooperativeGestures) {
        container.addEventListener("wheel", onWheel, { passive: false, capture: true });
        container.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
        cleanupNearbyLock = () => {
          container.removeEventListener("wheel", onWheel, { capture: true });
          container.removeEventListener("touchmove", onTouchMove, { capture: true });
        };
      }
      map = m;
      mapRef.current = m;
      m.on("load", () => {
        m.addSource("region", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        // Faint oxblood fill and a solid oxblood border, like Google Maps' neighbourhood outlines.
        m.addLayer({ id: "region-fill", type: "fill", source: "region", paint: { "fill-color": "#4E1B23", "fill-opacity": 0.07 } });
        m.addLayer({ id: "region-border", type: "line", source: "region", paint: { "line-color": "#4E1B23", "line-width": 2.5, "line-opacity": 0.9 } });
        showRegion(m, ref.current, regionRef.current, properties, litRef.current);
        if (regionRef.current) moveToRegion(m, regionRef.current, properties, banner ? FIT_PADDING : 80, 0);
        else panToLit(m, properties, litRef.current);
        setHints(offscreenHints(m, properties, litRef.current));
        regroup();
      });
      m.on("zoomend", () => regroup());
      // C-W-91: keep the edge arrows right while the map is dragged, zoomed or gliding.
      m.on("move", () => {
        const next = offscreenHints(m, properties, litRef.current);
        setHints((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      });
      m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), banner ? "bottom-right" : "top-right");
      // C-W-47: scrolling the mouse wheel or trackpad over the map zooms the map (Melvin expected this; he had to pinch or double-click before).

      const bounds = new mapboxgl.LngLatBounds();
      const pins: Pin[] = [];
      const bubbles: import("mapbox-gl").Marker[] = [];
      const regroup = () => groupOverlapping(m, mapboxgl, pins, bubbles);
      regroupRef.current = regroup;
      for (const p of nearby ? [] : properties) {
        // Every pin shows its name pill directly in Oxblood; only pins within PIN_GAP px merge into a group pill.
        const el = document.createElement("a");
        el.href = `/properties/${p.slug}`;
        el.textContent = p.name;
        el.setAttribute("aria-label", formatPropertyTitle(p.name, p.area));
        el.dataset.slug = p.slug;
        el.className = "whitespace-nowrap rounded-full bg-oxblood px-3 py-1 text-xs font-medium text-paper shadow-md ring-2 ring-paper transition-colors duration-150 hover:z-10 hover:bg-ink";
        new mapboxgl.Marker({ element: el }).setLngLat(p.lngLat).addTo(m);
        pins.push({ slug: p.slug, name: p.name, area: p.area, lngLat: p.lngLat, el });
        bounds.extend(p.lngLat);
      }
      for (const pl of nearby ?? []) {
        // C-W-62: a blue pin; the place's name shows above it on hover, or on tap (tapping focuses it).
        const el = document.createElement("span");
        el.tabIndex = 0;
        el.setAttribute("aria-label", pl.name);
        el.className = "group relative block cursor-pointer outline-none hover:z-10 focus:z-10";
        el.innerHTML = `<span class="block origin-bottom transition-transform duration-150 group-hover:scale-110 group-focus:scale-110">${pinSvg(NEARBY_PIN, 22)}</span>`;
        const tag = document.createElement("span");
        tag.textContent = pl.name;
        tag.className = "pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-xs text-white opacity-0 shadow transition-opacity duration-150 group-hover:opacity-100 group-focus:opacity-100";
        el.append(tag);
        new mapboxgl.Marker({ element: el, anchor: "bottom" }).setLngLat(pl.lngLat).addTo(m);
        bounds.extend(pl.lngLat);
      }
      if (nearby) {
        // The development: a bigger red pin with its name always showing above it. Added last so it sits on top of the blue pins.
        for (const p of properties) {
          const el = document.createElement("div");
          el.className = "z-20 flex flex-col items-center";
          el.setAttribute("aria-label", formatPropertyTitle(p.name, p.area));
          const tag = document.createElement("span");
          tag.textContent = p.name;
          tag.className = "mb-1 whitespace-nowrap rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-ink shadow";
          el.append(tag);
          el.insertAdjacentHTML("beforeend", pinSvg(HOME_PIN, 32));
          new mapboxgl.Marker({ element: el, anchor: "bottom" }).setLngLat(p.lngLat).addTo(m);
          bounds.extend(p.lngLat);
        }
      }
      if (nearby && nearby.length > 0) {
        // Fit every nearby place in view, then start one zoom level closer (same as one click on the + button; Aariz's pick, 2 Dec).
        m.fitBounds(bounds, { padding: 80, maxZoom: 15, duration: 0 });
        m.setZoom(m.getZoom() + 1);
        // The development's own red pin always starts in the middle of the map (Aariz, 4 Dec); the zoom level above stays.
        if (properties[0]) m.setCenter(properties[0].lngLat);
      } else if (properties.length > 1) {
        m.fitBounds(bounds, { padding: banner ? FIT_PADDING : 80, maxZoom: 14, duration: 0 });
        // Start one zoom level closer than "all pins in view" (same as one click on the + button), but only if every
        // listing still shows. With only a few listings close together the extra level pushed them all off the map (Aariz, 4 Dec).
        const fit = m.getZoom();
        m.setZoom(fit + 1);
        const { clientWidth: w, clientHeight: h } = m.getContainer();
        const allShow = properties.every((p) => {
          const { x, y } = m.project(p.lngLat);
          return x >= 40 && x <= w - 40 && y >= 40 && y <= h - 40;
        });
        if (!allShow) m.setZoom(fit);
      }
      else if (properties.length === 1) m.setCenter(properties[0].lngLat);
    });
    const closeGroupsOnOutsideTap = (e: PointerEvent) => {
      const target = e.target as Node | null;
      ref.current?.querySelectorAll<HTMLElement>('[data-group-slugs][data-open="true"]').forEach((el) => {
        if (!target || !el.contains(target)) {
          el.dataset.open = "false";
          el.style.zIndex = "2";
          el.querySelector("button")?.setAttribute("aria-expanded", "false");
        }
      });
    };
    document.addEventListener("pointerdown", closeGroupsOnOutsideTap);

    return () => {
      cancelled = true;
      cleanupNearbyLock();
      document.removeEventListener("pointerdown", closeGroupsOnOutsideTap);
      map?.remove();
      mapRef.current = null;
      regroupRef.current = () => {};
    };
  }, [properties, banner, nearby]);

  // When the filters change: outline the region and colour the matching pins (C-W-64 / C-W-91).
  // A new region moves and zooms the map to that region (C-W-64). Any other filter slides the map, at the same zoom,
  // to show as many matching listings as it can (C-W-91).
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !m.isStyleLoaded()) return;
    showRegion(m, ref.current, region, properties, lit);
    if (prevRegion.current !== region) {
      prevRegion.current = region;
      moveToRegion(m, region, properties, banner ? FIT_PADDING : 80, 800);
    } else panToLit(m, properties, lit);
    setHints(offscreenHints(m, properties, lit));
    regroupRef.current(); // recolour the count badges; a move or zoom started above regroups again when it ends
  }, [region, lit, properties, banner]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex h-full min-h-[560px] items-center justify-center rounded-lg border border-line bg-surface p-6 text-center text-sm text-muted">
        Map unavailable: NEXT_PUBLIC_MAPBOX_TOKEN is not set.
      </div>
    );
  }

  return (
    <div className={banner ? "absolute inset-0" : cn("relative overflow-hidden rounded-lg border border-line [&_.mapboxgl-ctrl-logo]:hidden [&_.mapboxgl-scroll-zoom-blocker]:z-40 [&_.mapboxgl-touch-pan-blocker]:z-40", className)}>
      {/* Mapbox's CSS sets the map box to position:relative, so the map fills a full-size inner box. */}
      <div className="absolute inset-0">
        <div ref={ref} className="h-full w-full" />
      </div>
      {hints.map((h) => (
        <button
          key={h.side}
          type="button"
          onClick={() => mapRef.current?.easeTo({ center: h.center, duration: 800 })}
          aria-label={`Show ${h.count} more matching ${h.count === 1 ? "property" : "properties"} off the ${h.side} of the map`}
          className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-[#1A73E8] px-2.5 py-1 text-xs font-medium text-white shadow transition-colors hover:bg-[#1557B0]"
          style={{ left: h.x, top: h.y }}
        >
          <ArrowRight className="h-3.5 w-3.5" style={{ transform: `rotate(${h.angle}deg)` }} aria-hidden />
          {h.count} more
        </button>
      ))}
    </div>
  );
}
