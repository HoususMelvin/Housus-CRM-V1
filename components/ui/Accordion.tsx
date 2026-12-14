"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

// Click to reveal. Animating the grid row from 0fr to 1fr slides the content open to its real height.
export function AccordionItem({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-4 py-5 text-left text-lg font-medium"
      >
        {title}
        <ChevronDown className={`h-5 w-5 shrink-0 transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`} />
      </button>
      <div
        id={id}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden">
          <div className="pb-5 text-muted">{children}</div>
        </div>
      </div>
    </div>
  );
}
