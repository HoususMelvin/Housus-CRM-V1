"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, FileCheck2, MessageCircle, Plus, X } from "lucide-react";
import { StyledSelect } from "@/components/ui/StyledSelect";
import {
  addChecklistItem,
  updateDocumentStatus,
} from "@/lib/actions/transaction-workspace";
import { toWhatsAppHref } from "@/lib/contact-links";
import type { DealRecord } from "@/data/dashboard";

export function PendingDocsModal({
  open,
  deals,
  onClose,
  onOpenDeal,
  onVerifiedDoc,
  onToast,
}: {
  open: boolean;
  deals: DealRecord[];
  onClose: () => void;
  onOpenDeal: (dealId: string) => void;
  onVerifiedDoc: (dealId: string, docId: string) => void;
  onToast: (msg: string) => void;
}) {
  const router = useRouter();
  const activeDeals = useMemo(() => deals.filter((d) => !d.isArchived), [deals]);
  const [busyDocId, setBusyDocId] = useState<string | null>(null);
  const [verifiedIds, setVerifiedIds] = useState<Set<string>>(new Set());
  const [newDealId, setNewDealId] = useState<string>("");
  const [newDocName, setNewDocName] = useState<string>("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!open) {
      setVerifiedIds(new Set());
      return;
    }
    if (!newDealId && activeDeals[0]) {
      setNewDealId(activeDeals[0].id);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, activeDeals, newDealId]);

  if (!open) return null;

  const flatRows = activeDeals.flatMap((deal) =>
    (deal.pendingDocs ?? []).map((doc) => ({
      deal,
      doc,
      isJustVerified: verifiedIds.has(doc.id),
    })),
  );

  const remainingCount = flatRows.filter((r) => !r.isJustVerified).length;

  async function handleToggleVerify(deal: DealRecord, docId: string, docName: string) {
    const currentlyVerified = verifiedIds.has(docId);
    const nextStatus = currentlyVerified ? "pending" : "verified";
    setBusyDocId(docId);
    const res = await updateDocumentStatus(docId, deal.id, nextStatus);
    setBusyDocId(null);
    if (!res.ok) {
      onToast(res.error);
      return;
    }
    setVerifiedIds((prev) => {
      const next = new Set(prev);
      if (currentlyVerified) next.delete(docId);
      else next.add(docId);
      return next;
    });
    if (!currentlyVerified) {
      onVerifiedDoc(deal.id, docId);
      onToast(`Verified "${docName}" for ${deal.buyer}.`);
    } else {
      onToast(`Reopened "${docName}" as pending.`);
    }
    router.refresh();
  }

  async function handleAddDoc(e: React.FormEvent) {
    e.preventDefault();
    const targetId = newDealId || activeDeals[0]?.id;
    if (!targetId || !newDocName.trim()) return;
    setAdding(true);
    const res = await addChecklistItem(targetId, newDocName.trim());
    setAdding(false);
    if (!res.ok) {
      onToast(res.error);
      return;
    }
    const targetDeal = activeDeals.find((d) => d.id === targetId);
    onToast(`Added "${newDocName.trim()}" to ${targetDeal?.buyer ?? "deal"} checklist.`);
    setNewDocName("");
    router.refresh();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-onyx/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-alabaster text-onyx shadow-2xl hairline-border">
        {/* HEADER */}
        <div className="flex items-center justify-between bg-mahogany px-6 py-5 text-[#E8DED2]">
          <div>
            <span className="micro-label text-[9px] text-taupe">
              Compliance &amp; Closing Queue
            </span>
            <h3 className="mt-0.5 font-serif text-2xl text-[#E8DED2]">
              Pending Documents Checklist ({remainingCount})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg p-1.5 text-taupe transition hover:text-[#E8DED2]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {/* PENDING DOCUMENTS QUEUE LIST */}
        <div className="flex-1 overflow-y-auto p-6">
          {flatRows.length === 0 ? (
            <div className="rounded-xl bg-bone/55 p-8 text-center hairline-border">
              <FileCheck2 className="mx-auto h-7 w-7 text-emerald-800" aria-hidden />
              <p className="mt-2 font-serif text-lg text-onyx">
                All active deal checklists are verified
              </p>
              <p className="mt-1 text-xs text-onyx/60">
                Add a required SPA, booking form, or loan document to any client below.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line overflow-hidden rounded-xl bg-bone/45 hairline-border">
              {flatRows.map(({ deal, doc, isJustVerified }) => {
                const waHref = toWhatsAppHref(
                  deal.clientPhone,
                  `Hi ${deal.buyer.split(" ")[0]}, gentle follow-up on "${doc.name}" for ${deal.property}. Let me know if you need anything from our side.`,
                );
                return (
                  <div
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs transition hover:bg-bone/80"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <button
                        type="button"
                        disabled={busyDocId === doc.id}
                        onClick={() => handleToggleVerify(deal, doc.id, doc.name)}
                        title={isJustVerified ? "Mark as pending" : "Mark document verified"}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border transition ${
                          isJustVerified
                            ? "border-emerald-800 bg-emerald-800 text-[#E8DED2]"
                            : "border-onyx/35 bg-alabaster hover:border-oxblood"
                        }`}
                      >
                        {isJustVerified && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-medium text-sm ${
                            isJustVerified ? "text-onyx/45 line-through" : "text-onyx"
                          }`}
                        >
                          {doc.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-onyx/65">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenDeal(deal.id);
                            }}
                            className="cursor-pointer font-medium text-onyx hover:text-oxblood hover:underline"
                          >
                            {deal.buyer}
                          </button>
                          <span>•</span>
                          <span className="truncate">{deal.property}</span>
                          <span>•</span>
                          <span className="rounded-full bg-alabaster px-2 py-0.5 micro-label text-[7px] text-onyx hairline-border">
                            {deal.stage}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Request "${doc.name}" via WhatsApp`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-alabaster px-2.5 py-1 micro-label text-[8px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                        >
                          <MessageCircle className="h-3 w-3" />
                          Chase
                        </a>
                      )}
                      <Link
                        href={`/dashboard/transactions/${deal.id}#checklist`}
                        onClick={onClose}
                        className="inline-flex min-h-[32px] items-center rounded-lg bg-alabaster px-2.5 py-1 micro-label text-[8px] text-oxblood hairline-border transition hover:border-oxblood"
                      >
                        Full Checklist →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* INLINE QUICK-ADD CHECKLIST ITEM FOOTER */}
        {activeDeals.length > 0 && (
          <form
            onSubmit={handleAddDoc}
            className="space-y-2.5 bg-bone/75 px-6 py-4 hairline-t"
          >
            <span className="block micro-label text-[8px] text-oxblood">
              Add Required Document to Deal
            </span>
            <div className="flex flex-col gap-2 sm:flex-row">
              <StyledSelect
                value={newDealId}
                onChange={(e) => setNewDealId(e.target.value)}
                className="bg-alabaster py-2.5 sm:w-56"
              >
                {activeDeals.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.buyer} — {d.property}
                  </option>
                ))}
              </StyledSelect>
              <input
                type="text"
                value={newDocName}
                onChange={(e) => setNewDocName(e.target.value)}
                placeholder="Document title (e.g. SPA Draft, IC Copy, Loan Offer Letter)…"
                className="h-10 flex-1 rounded-lg bg-alabaster px-3.5 text-xs text-onyx hairline-border placeholder:text-onyx/45 focus:border-oxblood focus:outline-none"
              />
              <button
                type="submit"
                disabled={adding || !newDocName.trim()}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-oxblood px-4 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {adding ? "Adding…" : "Add"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
