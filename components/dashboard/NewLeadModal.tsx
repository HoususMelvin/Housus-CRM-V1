"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { StyledSelect } from "@/components/ui/StyledSelect";
import { PIPELINE_STAGES, type PipelineStage } from "@/data/dashboard";

export interface CreateDealModalInput {
  property: string;
  enclave: string;
  price: number;
  buyer: string;
  phone?: string;
  email?: string;
  type?: string;
  stage: PipelineStage;
  note?: string;
}

export function NewLeadModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (deal: CreateDealModalInput) => void;
}) {
  const [property, setProperty] = useState("");
  const [enclave, setEnclave] = useState("KLCC");
  const [price, setPrice] = useState("");
  const [buyer, setBuyer] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState("buy");
  const [stage, setStage] = useState<PipelineStage>("New Lead");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(price) || 0;
    if (!property.trim() || !buyer.trim()) return;
    onCreate({
      property: property.trim(),
      enclave,
      price: numericPrice,
      buyer: buyer.trim(),
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      type,
      stage,
      note: notes.trim() || undefined,
    });
    setProperty("");
    setPrice("");
    setBuyer("");
    setPhone("");
    setEmail("");
    setType("buy");
    setStage("New Lead");
    setNotes("");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-onyx/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl bg-alabaster text-onyx shadow-2xl hairline-border">
        <div className="flex items-center justify-between bg-mahogany px-6 py-5 text-[#E8DED2]">
          <div>
            <span className="micro-label text-[9px] text-taupe">Agent Desk Intake</span>
            <h3 className="mt-0.5 font-serif text-2xl text-[#E8DED2]">Add New Client / Deal</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-md p-1.5 text-taupe transition hover:text-[#E8DED2]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
                Client Name *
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
                Phone / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., +60123456789"
                className="w-full rounded-lg bg-bone/60 px-3.5 py-2.5 text-sm hairline-border focus:border-oxblood focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
                Client Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                className="w-full rounded-lg bg-bone/60 px-3.5 py-2.5 text-sm hairline-border focus:border-oxblood focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
                Enquiry Type
              </label>
              <StyledSelect
                value={type}
                onChange={(e) => setType(e.target.value)}
                wrapperClassName="w-full"
                className="rounded-lg bg-bone/60 py-2.5 text-sm"
              >
                <option value="buy">Buy</option>
                <option value="rental">Rent</option>
                <option value="sell">Sell</option>
                <option value="property_management">Property Management</option>
              </StyledSelect>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
              Property / Development *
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                <option value="TRX">TRX</option>
                <option value="U-Thant">U-Thant</option>
              </StyledSelect>
            </div>
            <div>
              <label className="mb-1.5 block micro-label text-[9px] text-onyx/70">
                Est. Value (MYR)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="3500000"
                className="w-full rounded-lg bg-bone/60 px-3.5 py-2.5 text-sm tabular-nums hairline-border focus:border-oxblood focus:outline-none"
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
