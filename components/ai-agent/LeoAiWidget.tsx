"use client";

import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";

// AI assistant placeholder (Real Brokerage's "Leo" / Serhant reference). Wire to /api/chat later.
export function LeoAiWidget() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("housus:open-ai", show);
    return () => window.removeEventListener("housus:open-ai", show);
  }, []);
  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-[min(340px,calc(100vw-40px))] rounded-lg border border-line bg-surface p-5 shadow-xl">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium">Housus AI assistant</p>
              <p className="mt-1 text-sm text-muted">Ask about developments, prices or areas.</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close assistant" className="-m-2 p-2">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 rounded-md bg-paper p-3 text-sm text-muted">The assistant is coming soon.</div>
          <input className="field mt-3" placeholder="Type a question…" disabled />
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="ml-auto flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-white shadow-lg transition-transform duration-200 hover:-translate-y-0.5"
      >
        <Sparkles className="h-4 w-4" aria-hidden />
        Ask Housus AI
      </button>
    </div>
  );
}
