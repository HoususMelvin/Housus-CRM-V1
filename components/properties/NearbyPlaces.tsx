"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { NearbyGroup } from "@/data/propertyDetails";

function NearbyCategory({ group }: { group: NearbyGroup }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className="border-b border-line">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 py-3.5 text-left font-semibold"
      >
        <span>{group.category}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        id={id}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden">
          <ul className="pb-4">
            {group.places.map((pl) => (
              <li
                key={pl.name}
                className="flex justify-between gap-3 border-t border-line/60 py-2.5 text-[15px] first:border-t-0"
              >
                <span>{pl.name}</span>
                <span className="shrink-0 text-muted">
                  {pl.km !== undefined ? `${pl.km} km` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function NearbyPlaces({ groups }: { groups: NearbyGroup[] }) {
  return (
    <div className="mt-8 grid grid-cols-1 items-start gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((g) => (
        <NearbyCategory key={g.category} group={g} />
      ))}
    </div>
  );
}
