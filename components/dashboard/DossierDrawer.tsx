"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Archive, Copy, Mail, MessageCircle, Phone, RotateCcw, X } from "lucide-react";
import { PIPELINE_STAGES, type DealRecord } from "@/data/dashboard";
import { toMailtoHref, toTelHref, toWhatsAppHref } from "@/lib/contact-links";

function formatMYR(amount: number) {
  return `RM ${amount.toLocaleString("en-MY")}`;
}

export function DossierDrawer({
  deal,
  onClose,
  onAdvanceStage,
  onToggleArchive,
  onLogNote,
  onGenerateSummary,
}: {
  deal: DealRecord | null;
  onClose: () => void;
  onAdvanceStage: (dealId: string) => void;
  onToggleArchive?: (dealId: string, archived: boolean) => void;
  onLogNote: (dealId: string) => void;
  onGenerateSummary: (deal: DealRecord) => void;
}) {
  const isOpen = deal !== null;
  const currentIdx = deal ? PIPELINE_STAGES.indexOf(deal.stage) : -1;
  const nextStage =
    deal && !deal.isArchived && currentIdx >= 0 && currentIdx < PIPELINE_STAGES.length - 1
      ? PIPELINE_STAGES[currentIdx + 1]
      : null;

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  async function handleCopySummary() {
    if (!deal) return;
    const summary = [
      `Housus Client Briefing — ${deal.buyer} (${deal.shortRef})`,
      `Property: ${deal.property} (${deal.enclave})`,
      `Stage: ${deal.stage} (${deal.probability}%)`,
      `Value: ${formatMYR(deal.price)} | Est. Fee: ${formatMYR(deal.fee)}`,
      deal.clientPhone ? `Phone: ${deal.clientPhone}` : null,
      deal.clientEmail ? `Email: ${deal.clientEmail}` : null,
      deal.pendingDocNames.length > 0 ? `Pending Docs: ${deal.pendingDocNames.join(", ")}` : null,
      `Notes: ${deal.notes[0] ?? deal.preferences}`,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      // Non-HTTPS fallback ignored
    }
    onGenerateSummary(deal);
  }

  const waHref = deal ? toWhatsAppHref(deal.clientPhone) : null;
  const telHref = deal ? toTelHref(deal.clientPhone) : null;
  const mailHref = deal ? toMailtoHref(deal.clientEmail, `Housus Real Estate — ${deal.property}`) : null;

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
            <div className="flex-1 space-y-5 overflow-y-auto p-6 sm:p-7">
              <div className="flex items-start justify-between gap-3 pb-4 hairline-b">
                <div>
                  <span className="micro-label text-[9px] text-oxblood">
                    {deal.enclave} • {deal.shortRef}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl leading-tight text-onyx sm:text-3xl">
                    {deal.property}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dossier"
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-onyx/65 hairline-border transition hover:border-oxblood hover:text-oxblood"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-bone/75 p-4 tabular-nums hairline-border">
                <div>
                  <span className="micro-label block text-[8px] text-onyx/55">Asking / Offer</span>
                  <span className="font-serif text-xl font-medium text-onyx sm:text-2xl">
                    {formatMYR(deal.price)}
                  </span>
                </div>
                <div>
                  <span className="micro-label block text-[8px] text-onyx/55">Est. Agency Fee</span>
                  <span className="font-serif text-xl font-medium text-oxblood sm:text-2xl">
                    {formatMYR(deal.fee)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="micro-label text-[9px] text-onyx/65">Pipeline Stage</span>
                  <span className="micro-label text-[9px] font-semibold text-oxblood">
                    {deal.isArchived ? "Archived / Lost" : `${deal.stage} (${deal.probability}%)`}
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
                {/* CLIENT & 1-TAP CONTACT */}
                <div className="space-y-3 rounded-xl bg-bone/45 p-4 hairline-border">
                  <span className="micro-label block text-[8px] text-oxblood">
                    Client &amp; Direct Contact
                  </span>
                  <div>
                    <p className="font-serif text-lg font-medium text-onyx">{deal.buyer}</p>
                    <p className="mt-0.5 text-onyx/65">{deal.buyerOrigin}</p>
                    {deal.clientEmail && <p className="mt-0.5 text-onyx/65">{deal.clientEmail}</p>}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-oxblood px-3 py-1.5 micro-label text-[8px] text-[#E8DED2] transition hover:bg-mahogany"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-alabaster px-3 py-1.5 micro-label text-[8px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    )}
                    {mailHref && (
                      <a
                        href={mailHref}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-alabaster px-3 py-1.5 micro-label text-[8px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </a>
                    )}
                  </div>

                  <p className="text-onyx/75">{deal.financing}</p>
                  <p className="pt-1 italic text-onyx/65">&ldquo;{deal.preferences}&rdquo;</p>
                </div>

                {/* CHECKLIST & WORKSPACE LINKS */}
                <div className="space-y-2.5 rounded-xl bg-bone/45 p-4 hairline-border">
                  <div className="flex items-center justify-between">
                    <span className="micro-label text-[8px] text-oxblood">
                      Checklist &amp; Workspace
                    </span>
                    <span className="text-[11px] font-medium text-onyx/70">
                      {deal.pendingDocsCount > 0
                        ? `${deal.pendingDocsCount} pending`
                        : `${deal.verifiedDocsCount} verified`}
                    </span>
                  </div>

                  {deal.pendingDocNames.length > 0 ? (
                    <ul className="space-y-1 text-onyx/85">
                      {deal.pendingDocNames.map((docName) => (
                        <li key={docName} className="flex items-center justify-between gap-2 rounded bg-alabaster/80 px-2.5 py-1.5 hairline-border">
                          <span>{docName}</span>
                          <span className="micro-label text-[8px] text-oxblood">Pending</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="leading-relaxed text-onyx/75">{deal.legalStatus}</p>
                  )}

                  <div className="flex flex-wrap gap-3 pt-2 hairline-t">
                    <Link
                      href={`/dashboard/clients/${deal.id}`}
                      className="micro-label text-[9px] text-oxblood hover:underline"
                    >
                      Open Client Workspace →
                    </Link>
                    <Link
                      href={`/dashboard/transactions/${deal.id}#checklist`}
                      className="micro-label text-[9px] text-onyx/75 hover:text-oxblood hover:underline"
                    >
                      Financials &amp; Checklist →
                    </Link>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <span className="micro-label block text-[9px] text-onyx/65">
                    Interaction Notes ({deal.notes.length})
                  </span>
                  {deal.notes.length === 0 ? (
                    <p className="rounded-lg bg-bone/45 p-3 text-onyx/55 hairline-border">
                      No notes recorded yet.
                    </p>
                  ) : (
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
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 bg-bone p-4 hairline-t sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLogNote(deal.id)}
                  className="min-h-[40px] flex-1 cursor-pointer rounded-lg bg-alabaster px-3 py-2 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood"
                >
                  Log Touchpoint
                </button>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-alabaster px-3 py-2 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Briefing
                </button>
                {onToggleArchive && (
                  <button
                    type="button"
                    onClick={() => onToggleArchive(deal.id, !deal.isArchived)}
                    title={deal.isArchived ? "Restore deal to pipeline" : "Mark deal Lost / Archive"}
                    className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-alabaster px-3 py-2 micro-label text-[9px] text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood"
                  >
                    {deal.isArchived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                    {deal.isArchived ? "Restore" : "Archive"}
                  </button>
                )}
              </div>

              {!deal.isArchived && (
                <button
                  type="button"
                  disabled={!nextStage}
                  onClick={() => onAdvanceStage(deal.id)}
                  className="min-h-[42px] w-full cursor-pointer rounded-lg bg-oxblood px-4 py-2.5 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany disabled:cursor-default disabled:opacity-60"
                >
                  {nextStage ? `Advance to ${nextStage} →` : "Transaction Closed"}
                </button>
              )}
            </div>
          </>
        )}
      </aside>
    </>
  );
}
