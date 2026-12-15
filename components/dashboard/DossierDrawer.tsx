"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { PIPELINE_STAGES, type DealRecord } from "@/data/dashboard";

function formatMYR(amount: number) {
  return `RM ${amount.toLocaleString("en-MY")}`;
}

export function DossierDrawer({
  deal,
  onClose,
  onAdvanceStage,
  onLogNote,
  onGenerateSummary,
}: {
  deal: DealRecord | null;
  onClose: () => void;
  onAdvanceStage: (dealId: string) => void;
  onLogNote: (dealId: string) => void;
  onGenerateSummary: (deal: DealRecord) => void;
}) {
  const isOpen = deal !== null;
  const currentIdx = deal ? PIPELINE_STAGES.indexOf(deal.stage) : -1;
  const nextStage =
    deal && currentIdx >= 0 && currentIdx < PIPELINE_STAGES.length - 1
      ? PIPELINE_STAGES[currentIdx + 1]
      : null;

  return (
    <>
      <div
        className={`fixed inset-0 z-50 bg-onyx/45 backdrop-blur-[2px] transition-opacity ${
          isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden
      />
      <aside
        aria-label="Client and deal dossier"
        className={`fixed right-0 top-0 z-50 flex h-screen w-full max-w-lg flex-col justify-between bg-alabaster text-onyx shadow-dossier hairline-l transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {deal && (
          <>
            <div className="flex-1 space-y-6 overflow-y-auto p-7">
              <div className="flex items-start justify-between pb-5 hairline-b">
                <div>
                  <span className="micro-label text-[9px] text-oxblood">
                    {deal.enclave} • {deal.id}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl leading-tight text-onyx sm:text-3xl">
                    {deal.property}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dossier"
                  className="cursor-pointer rounded-lg p-2 text-onyx/65 hairline-border transition hover:text-oxblood"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-xl bg-bone/75 p-4 tabular-nums hairline-border">
                <div>
                  <span className="micro-label block text-[8px] text-onyx/55">Asking / Offer</span>
                  <span className="font-serif text-2xl font-medium text-onyx">
                    {formatMYR(deal.price)}
                  </span>
                </div>
                <div>
                  <span className="micro-label block text-[8px] text-onyx/55">Est. Agency Fee</span>
                  <span className="font-serif text-2xl font-medium text-oxblood">
                    {formatMYR(deal.fee)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="micro-label text-[9px] text-onyx/65">Pipeline Stage</span>
                  <span className="micro-label text-[9px] font-semibold text-oxblood">
                    {deal.stage} ({deal.probability}%)
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {PIPELINE_STAGES.map((st, idx) => (
                    <div
                      key={st}
                      className={`h-1.5 rounded-full ${
                        idx <= currentIdx ? "bg-oxblood" : "bg-taupe/30"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-2 rounded-xl bg-bone/45 p-4 hairline-border">
                  <span className="micro-label block text-[8px] text-oxblood">
                    Property Specifications
                  </span>
                  <p className="font-medium text-onyx">{deal.specs}</p>
                </div>

                <div className="space-y-2 rounded-xl bg-bone/45 p-4 hairline-border">
                  <span className="micro-label block text-[8px] text-oxblood">
                    Client &amp; Financing
                  </span>
                  <p className="font-semibold text-onyx">
                    {deal.buyer}{" "}
                    <span className="font-normal text-onyx/60">({deal.buyerOrigin})</span>
                  </p>
                  <p className="text-onyx/75">{deal.financing}</p>
                  <p className="pt-1 italic text-onyx/65">&ldquo;{deal.preferences}&rdquo;</p>
                </div>

                <div className="space-y-2 rounded-xl bg-bone/45 p-4 hairline-border">
                  <span className="micro-label block text-[8px] text-oxblood">
                    Docs &amp; Legal Status
                  </span>
                  <p className="leading-relaxed text-onyx/80">{deal.legalStatus}</p>
                  <div className="flex flex-wrap gap-3 pt-2 hairline-t">
                    <Link
                      href={`/dashboard/transactions/${deal.id}`}
                      className="micro-label text-[9px] text-oxblood hover:underline"
                    >
                      Open Financials &amp; Docs →
                    </Link>
                    <Link
                      href={`/dashboard/clients/${deal.id}`}
                      className="micro-label text-[9px] text-onyx/75 hover:text-oxblood hover:underline"
                    >
                      Open Client Record →
                    </Link>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <span className="micro-label block text-[9px] text-onyx/65">
                    Activity Log
                  </span>
                  <ul className="space-y-2">
                    {deal.notes.map((n, i) => (
                      <li
                        key={i}
                        className="rounded-lg bg-bone/60 p-3 leading-relaxed text-onyx/80 hairline-border"
                      >
                        {n}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 bg-bone p-5 hairline-t">
              <button
                type="button"
                onClick={() => onLogNote(deal.id)}
                className="cursor-pointer rounded-lg bg-alabaster px-3.5 py-2.5 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood"
              >
                Log Viewing Note
              </button>
              <button
                type="button"
                onClick={() => onGenerateSummary(deal)}
                className="cursor-pointer rounded-lg bg-alabaster px-3.5 py-2.5 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood"
              >
                Prepare Summary
              </button>
              <button
                type="button"
                onClick={() => onAdvanceStage(deal.id)}
                className="cursor-pointer rounded-lg bg-oxblood px-4 py-2.5 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany"
              >
                {nextStage ? `Advance to ${nextStage} →` : "Transaction Closed"}
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
