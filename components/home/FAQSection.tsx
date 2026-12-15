import { faqs } from "@/data/faqs";
import { Reveal } from "@/components/ui/Reveal";
import { AccordionItem } from "@/components/ui/Accordion";

export function FAQSection({ className = "bg-paper" }: { className?: string }) {
  return (
    <section className={`section ${className}`}>
      <div className="container-site grid gap-10 lg:grid-cols-[1fr_2fr]">
        <Reveal>
          <p className="eyebrow">FAQ</p>
          <h2 className="mt-3 text-3xl lg:text-4xl 2xl:text-5xl">Questions buyers ask us</h2>
        </Reveal>
        <Reveal delay={0.1} className="divide-y divide-line border-y border-line">
          {faqs.map((f) => (
            <AccordionItem key={f.q} title={f.q}>
              {f.a}
            </AccordionItem>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
