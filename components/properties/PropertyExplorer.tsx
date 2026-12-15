"use client";

import { useMemo, useState } from "react";
import { LayoutGrid, List, Map } from "lucide-react";
import { DEFAULT_FILTERS, filterProperties, properties as staticProperties, type Property, type PropertyFilters } from "@/data/properties";
import { PropertyFilterBar } from "@/components/properties/PropertyFilterBar";
import { PropertyCard } from "@/components/properties/PropertyCard";
import { PropertyMapView } from "@/components/properties/PropertyMapView";
import { cn } from "@/lib/utils";

// /properties listings, laid out like serhant.com/home-search/listings: a row of filter dropdowns with the List / Map switch on the right,
// then the listings on the left and a map that stays in view on the right. "List" hides the map and shows the listings full width.
export function PropertyExplorer({
  initialFilters = DEFAULT_FILTERS,
  properties = staticProperties,
}: {
  initialFilters?: PropertyFilters;
  properties?: Property[];
}) {
  const [filters, setFilters] = useState<PropertyFilters>(initialFilters);
  const [view, setView] = useState<"grid" | "map">("map");
  const [hovered, setHovered] = useState<string | null>(null); // C-W-84: the listing under the mouse; its map pin lights up
  const results = useMemo(() => filterProperties(properties, filters), [properties, filters]);
  // C-W-91: the map always shows every listing (so it is never rebuilt), and the pins of the listings that match the filters turn oxblood.
  const filtering = filters.region !== "all" || filters.price !== "any" || filters.bedrooms !== 0 || filters.size !== "any" || filters.area !== "all";
  const lit = useMemo(() => (filtering ? new Set(results.map((p) => p.slug)) : null), [filtering, results]);
  const reset = () => setFilters(DEFAULT_FILTERS);
  const withMap = view === "map";

  const list =
    results.length === 0 ? (
      <div className="rounded-lg border border-dashed border-line p-12 text-center text-muted">
        No properties match these filters.{" "}
        <button className="underline" onClick={reset}>
          Reset filters
        </button>
      </div>
    ) : (
      <div className={cn("grid gap-x-6 gap-y-10 sm:grid-cols-2", !withMap && "lg:grid-cols-3 2xl:grid-cols-4")}>
        {results.map((p) => (
          <div key={p.slug} className="h-full" onMouseEnter={() => setHovered(p.slug)} onMouseLeave={() => setHovered(null)}>
            <PropertyCard property={p} />
          </div>
        ))}
      </div>
    );

  return (
    <section id="listings" className="container-site pb-16 lg:pb-24">
      {/* On every screen size the filter row and the map stay put; only the listings scroll, and they slide behind the filter row and the navigation bar.
          The filter row starts at the very top of the screen (112px top padding = the navigation bar + a gap) so nothing shows through above it.
          It is always one line (181px tall in all): on phones the dropdowns scroll sideways inside it. */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-paper pb-5 pt-28">
        <PropertyFilterBar layout="row" value={filters} onChange={setFilters} onReset={reset} count={results.length} />
        <div className="hidden shrink-0 rounded-full border border-line bg-surface p-1 lg:flex" role="tablist" aria-label="View">
          {(
            [
              { id: "grid", label: "List", Icon: LayoutGrid },
              { id: "map", label: "Map", Icon: Map },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={cn(
                "flex h-10 items-center gap-1.5 rounded-full px-4 text-sm transition-colors duration-200",
                view === id ? "bg-ink text-white" : "text-ink/70 hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className={cn("mt-6", withMap && "grid gap-6 lg:grid-cols-2")}>
        {/* Below 1024px there is no room for both: Map shows only the map, List shows only the listings. */}
        <div className={cn("min-w-0", withMap && "hidden lg:block")}>
          <p className="mb-5 text-[15px] text-muted">
            <span className="font-medium text-ink">{results.length}</span> {results.length === 1 ? "property" : "properties"}
          </p>
          {list}
        </div>
        {withMap && (
          // From 1024px the map sits on the right and stays in view while the listings scroll.
          <div>
            <div className="sticky top-[197px]">
              <PropertyMapView properties={properties} region={filters.region === "all" ? null : filters.region} lit={lit} hovered={hovered} className="h-[calc(100svh-213px)]" />
            </div>
          </div>
        )}
      </div>
      {/* Below 1024px the List / Map switch is one floating button at the bottom of the screen (copied from Serhant's phone layout). */}
      <button
        type="button"
        onClick={() => setView(withMap ? "grid" : "map")}
        className="fixed bottom-6 left-1/2 z-30 flex h-12 -translate-x-1/2 items-center gap-2 rounded-lg bg-ink px-5 font-medium text-white shadow-lg lg:hidden"
      >
        {withMap ? <List className="h-4 w-4" aria-hidden /> : <Map className="h-4 w-4" aria-hidden />}
        {withMap ? "View list" : "View map"}
      </button>
    </section>
  );
}
