"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { StyledSelect } from "@/components/ui/StyledSelect";
import { PIPELINE_STAGES, type DealRecord, type PipelineStage } from "@/data/dashboard";

export function NewLeadModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (deal: Omit<DealRecord, "id" | "fee" | "probability" | "notes"> & { notes?: string[] }) => void;
}) {
  const [property, setProperty] = useState("");
  const [enclave, setEnclave] = useState("KLCC");
  const [price, setPrice] = useState("");
  const [buyer, setBuyer] = useState("");
  const [stage, setStage] = useState<PipelineStage>("New Request");
  const [notes, setNotes] = useState("");

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!property.trim() || !buyer.trim() || !numericPrice) return;
    onCreate({
      property: property.trim(),
      enclave,
      price: numericPrice,
      buyer: buyer.trim(),
      buyerOrigin: "Agent Desk Entry",
      stage,
      specs: "Curated Residence • Freehold",
      legalStatus: notes.trim() || "New lead logged on agent desk.",
      financing: "To be verified",
      preferences: notes.trim() || "Initial client preferences pending.",
      notes: notes.trim() ? [notes.trim()] : [],
    });
    setProperty("");
    setPrice("");
    setBuyer("");
    setStage("New Request");
    setNotes("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-onyx/60 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg overflow-hidden rounded-xl bg-alabaster text-onyx shadow-2xl hairline-border">
        <div className="flex items-center justify-between bg-mahogany px-6 py-5 text-[#E8DED2]">
          <div>
            <span className="micro-label text-[9px] text-taupe">Agent Desk Intake</span>
            <h3 className="mt-0.5 font-serif text-2xl text-[#E8DED2]">Add New Lead / Deal</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer p-1 text-taupe transition hover:text-[#E8DED2]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
              Property / Development
            </label>
            <input
              required
              type="text"
              value={property}
              onChange={(e) => setProperty(e.target.value)}
              placeholder="e.g., Pavilion Square Luxury Residences"
              className="w-full rounded-lg bg-bone/60 px-3.5 py-2.5 text-sm hairline-border focus:border-oxblood focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
                KL Enclave
              </label>
              <StyledSelect
                value={enclave}
                onChange={(e) => setEnclave(e.target.value)}
                wrapperClassName="w-full"
                className="rounded-lg bg-bone/60 py-2.5 text-sm"
              >
                <option value="KLCC">KLCC</option>
                <option value="Damansara Heights">Damansara Heights</option>
                <option value="Taman Desa">Taman Desa</option>
                <option value="Bangsar">Bangsar</option>
                <option value="Mont Kiara">Mont Kiara</option>
              </StyledSelect>
            </div>
            <div>
              <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
                Budget / Price (MYR)
              </label>
              <input
                required
                type="number"
                min={300000}
                step={50000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="3500000"
                className="w-full rounded-lg bg-bone/60 px-3.5 py-2.5 text-sm tabular-nums hairline-border focus:border-oxblood focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
                Client Name
              </label>
              <input
                required
                type="text"
                value={buyer}
                onChange={(e) => setBuyer(e.target.value)}
                placeholder="e.g., Tan Sri Azman"
                className="w-full rounded-lg bg-bone/60 px-3.5 py-2.5 text-sm hairline-border focus:border-oxblood focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
                Pipeline Stage
              </label>
              <StyledSelect
                value={stage}
                onChange={(e) => setStage(e.target.value as PipelineStage)}
                wrapperClassName="w-full"
                className="rounded-lg bg-bone/60 py-2.5 text-sm"
              >
                {PIPELINE_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </StyledSelect>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
              Client Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred bedrooms, viewing availability, financing status..."
              className="w-full rounded-lg bg-bone/60 px-3.5 py-2 text-sm hairline-border focus:border-oxblood focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 hairline-t">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg px-4 py-2.5 micro-label text-[9px] text-onyx/75 hairline-border hover:text-onyx"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-oxblood px-5 py-2.5 micro-label text-[9px] text-[#E8DED2] hover:bg-mahogany"
            >
              Save to Pipeline
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
