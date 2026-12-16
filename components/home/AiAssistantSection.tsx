"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/SiteButton";

export function AiAssistantSection() {
  return (
    <section className="section bg-gradient-to-br from-[#1E1A16] via-[#2B231C] to-[#4A3826] text-white">
      <div className="container-site grid items-center gap-12 lg:grid-cols-2">
        {/* Mock conversation. Replace with a real screenshot once the assistant exists. */}
        <div className="mx-auto w-full max-w-md rounded-2xl bg-surface p-5 text-ink shadow-2xl">
          <div className="flex items-center gap-2 border-b border-line pb-3 text-sm font-medium">
            <Sparkles className="h-4 w-4 text-accent" /> Housus AI
          </div>
          <div className="mt-4 space-y-3 text-[15px]">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-ink px-4 py-2 text-white">
              3-bedroom units under RM 2M near Bangsar?
            </p>
            <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-paper px-4 py-2">
              Taman Desa New Residence has 3+1-bedroom units from about RM 2.15M, 10 minutes from Mid Valley. Shall I send the floor plans?
            </p>
          </div>
          <div className="mt-4 rounded-full border border-line px-4 py-2.5 text-sm text-muted">Ask about any development…</div>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/60">Housus AI</p>
          <h2 className="mt-3 text-3xl leading-tight lg:text-[44px]">Ask anything about a development, any time of day</h2>
          <p className="mt-5 max-w-lg text-lg text-white/75">
            Our AI assistant answers questions about prices, sizes, completion dates and areas, then connects you to an
            agent when you are ready.
          </p>
          <Button
            className="mt-8 rounded-full bg-surface text-ink hover:bg-surface/90"
            onClick={() => window.dispatchEvent(new Event("housus:open-ai"))}
          >
            <Sparkles className="h-4 w-4" /> Try Housus AI
          </Button>
        </div>
      </div>
    </section>
  );
}
