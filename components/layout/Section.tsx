import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  id?: string;
  tone?: "paper" | "white" | "dark"; // background: page cream, white, or the dark ink band
  width?: "site" | "text"; // site: full content width (up to 2200px); text: one readable column (~768px) for text-heavy blocks
  className?: string; // extra classes on the outer <section> (e.g. min-h-[100svh])
  innerClassName?: string; // extra classes on the inner width box
};

const TONES = { paper: "bg-paper", white: "bg-surface", dark: "bg-ink text-white" };

// Standard block for every page body: background band edge to edge, content inside the shared
// .container-site width, and the shared .section top/bottom spacing. Use this for every new section
// so all pages get the same widths, side padding and spacing on phones, tablets, laptops and wide monitors.
export function Section({ children, id, tone = "paper", width = "site", className = "", innerClassName = "" }: Props) {
  return (
    <section id={id} className={`section ${TONES[tone]} ${id ? "scroll-mt-24" : ""} ${className}`}>
      <div className={`container-site ${width === "text" ? "max-w-3xl" : ""} ${innerClassName}`}>{children}</div>
    </section>
  );
}
