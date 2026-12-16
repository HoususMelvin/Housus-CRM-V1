"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// In-page section nav (wireframe 06): sticks under the site header and underlines the section in view.
export function SectionNav({ sections }: { sections: { id: string; label: string; desktopOnly?: boolean }[] }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [sections]);

  return (
    <nav aria-label="Sections" className="sticky top-[84px] z-30 -mx-1 border-y border-line bg-paper/95 px-1 backdrop-blur">
      <ul className="flex gap-6 overflow-x-auto [scrollbar-width:none]">
        {sections.map((s) => (
          <li key={s.id} className={s.desktopOnly ? "hidden lg:block" : undefined}>
            <a
              href={`#${s.id}`}
              className={cn(
                "block whitespace-nowrap border-b-2 py-3.5 text-[15px] transition-colors",
                active === s.id ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
