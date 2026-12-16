import type { Metadata } from "next";
import { CareersQuestionnaire } from "@/components/home/CareersQuestionnaire";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: "Careers | Housus Real Estate",
  description: "Join Housus Real Estate as an agent and sell Kuala Lumpur's finest homes.",
  alternates: { canonical: "/careers" },
};

export default function CareersPage() {
  return (
    <section id="apply" className="section flex min-h-[100svh] scroll-mt-24 items-center overflow-hidden bg-ink pt-28 text-white lg:pt-32">
      <div className="container-site">
        <Reveal>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/60">Apply</p>
          <h2 className="mt-3 text-4xl leading-[1.05] lg:text-[56px]">Tell us about yourself</h2>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            Seven short questions. Our founders read every application and reply on WhatsApp.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <CareersQuestionnaire />
        </Reveal>
      </div>
    </section>
  );
}
