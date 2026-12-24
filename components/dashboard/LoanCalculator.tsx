"use client";

import { useMemo, useState } from "react";
import { Building2, Calculator, Check, Copy, FileText, MessageCircle } from "lucide-react";
import { StyledSelect } from "@/components/ui/StyledSelect";
import type { CalculatorProperty, DealRecord } from "@/data/dashboard";
import { calculatePropertyLoan } from "@/lib/loan-calculator";
import { toWhatsAppHref } from "@/lib/contact-links";

function formatMYR(amount: number): string {
  return `RM ${amount.toLocaleString("en-MY")}`;
}

export function LoanCalculator({
  properties,
  deals = [],
  onCopySummary,
  onSaveToClientNote,
}: {
  properties: CalculatorProperty[];
  deals?: DealRecord[];
  onCopySummary?: () => void;
  onSaveToClientNote?: (dealId: string, summaryText: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<"inventory" | "custom">(
    properties.length > 0 ? "inventory" : "custom",
  );
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(properties[0]?.id ?? "");
  const selectedProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) ?? properties[0] ?? null,
    [properties, selectedPropertyId],
  );

  const [selectedUnitType, setSelectedUnitType] = useState<string>(
    properties[0]?.units[0]?.type ?? "",
  );
  const selectedUnit = useMemo(() => {
    if (!selectedProperty || selectedProperty.units.length === 0) return null;
    return (
      selectedProperty.units.find((u) => u.type === selectedUnitType) ??
      selectedProperty.units[0]
    );
  }, [selectedProperty, selectedUnitType]);

  const [customPrice, setCustomPrice] = useState<number>(
    selectedUnit?.priceFrom ?? selectedProperty?.basePrice ?? 1_500_000,
  );
  const [customSqFt, setCustomSqFt] = useState<number>(
    selectedUnit?.builtUp ?? selectedProperty?.baseSize ?? 1_200,
  );
  const [downpaymentPct, setDownpaymentPct] = useState<number>(10);
  const [interestRatePct, setInterestRatePct] = useState<number>(4.1);
  const [tenureYears, setTenureYears] = useState<number>(30);
  const [copied, setCopied] = useState(false);
  const [targetDealId, setTargetDealId] = useState<string>("");
  const [savingNote, setSavingNote] = useState(false);

  const activeDeals = useMemo(() => deals.filter((d) => !d.isArchived), [deals]);
  const selectedDeal = useMemo(
    () => activeDeals.find((d) => d.id === targetDealId) ?? null,
    [activeDeals, targetDealId],
  );

  const effectivePrice =
    mode === "inventory"
      ? (selectedUnit?.priceFrom ?? selectedProperty?.basePrice ?? customPrice)
      : customPrice;
  const effectiveSqFt =
    mode === "inventory"
      ? (selectedUnit?.builtUp ?? selectedProperty?.baseSize ?? customSqFt)
      : customSqFt;

  const result = useMemo(
    () =>
      calculatePropertyLoan({
        price: effectivePrice,
        downpaymentPct,
        interestRatePct,
        tenureYears,
        builtUpSqFt: effectiveSqFt,
      }),
    [effectivePrice, downpaymentPct, interestRatePct, tenureYears, effectiveSqFt],
  );

  function buildSummaryText(): string {
    const projectLabel =
      mode === "inventory" && selectedProperty
        ? `${selectedProperty.title}${selectedUnit ? ` — ${selectedUnit.type}` : ""}`
        : "Custom Property Estimate";

    return [
      `*Housus Financing Estimate — ${projectLabel}*`,
      `Property Price: ${formatMYR(result.price)}${result.pricePerSqFt ? ` (${formatMYR(result.pricePerSqFt)}/sq.ft)` : ""}`,
      `Downpayment (${downpaymentPct}%): ${formatMYR(result.downpaymentAmount)}`,
      `Loan Amount (${100 - downpaymentPct}%): ${formatMYR(result.loanAmount)}`,
      `Rate & Tenure: ${interestRatePct.toFixed(2)}% p.a. • ${tenureYears} years`,
      `Est. Monthly Installment: ${formatMYR(result.monthlyInstallment)} / month`,
      `Est. MOT + Loan Stamp Duty: ${formatMYR(result.motStampDuty + result.loanStampDuty)}`,
      `Total Upfront Cash Needed: ${formatMYR(result.totalUpfrontCash)}`,
      `Recommended Min. Gross Income: ${formatMYR(result.recommendedMinIncome)} / month`,
    ].join("\n");
  }

  function handlePropertyChange(nextId: string) {
    setSelectedPropertyId(nextId);
    const nextProp = properties.find((p) => p.id === nextId);
    if (nextProp) {
      const firstUnit = nextProp.units[0];
      setSelectedUnitType(firstUnit?.type ?? "");
      setCustomPrice(firstUnit?.priceFrom ?? nextProp.basePrice);
      setCustomSqFt(firstUnit?.builtUp ?? nextProp.baseSize);
    }
  }

  function handleUnitChange(nextType: string) {
    setSelectedUnitType(nextType);
    const unit = selectedProperty?.units.find((u) => u.type === nextType);
    if (unit) {
      setCustomPrice(unit.priceFrom);
      setCustomSqFt(unit.builtUp);
    }
  }

  async function handleCopy() {
    const text = buildSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopySummary?.();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS contexts; ignore silently.
    }
  }

  async function handleSaveToClient() {
    if (!targetDealId || !onSaveToClientNote) return;
    setSavingNote(true);
    await onSaveToClientNote(targetDealId, buildSummaryText().replace(/\*/g, ""));
    setSavingNote(false);
  }

  const clientWhatsAppHref = selectedDeal
    ? toWhatsAppHref(selectedDeal.clientPhone, buildSummaryText())
    : null;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 hairline-b">
        <div>
          <span className="micro-label text-oxblood">Pricing &amp; Mortgage Desk</span>
          <h2 className="mt-0.5 font-serif text-2xl text-onyx">
            Property Pricing &amp; Loan Calculator
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {properties.length > 0 && (
            <button
              type="button"
              onClick={() => setMode("inventory")}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 micro-label text-[9px] hairline-border transition ${
                mode === "inventory"
                  ? "bg-mahogany text-[#E8DED2]"
                  : "bg-bone text-onyx/75 hover:text-oxblood"
              }`}
            >
              Housus Inventory
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode("custom")}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 micro-label text-[9px] hairline-border transition ${
              mode === "custom"
                ? "bg-mahogany text-[#E8DED2]"
                : "bg-bone text-onyx/75 hover:text-oxblood"
            }`}
          >
            Custom Price
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: INPUTS */}
        <div className="space-y-5 rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border lg:col-span-6">
          {mode === "inventory" && selectedProperty ? (
            <div className="space-y-4 pb-4 hairline-b">
              <div>
                <label className="micro-label text-[9px] text-onyx/60">Project</label>
                <div className="relative mt-1.5">
                  <Building2
                    className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-oxblood/60"
                    aria-hidden
                  />
                  <StyledSelect
                    value={selectedProperty.id}
                    onChange={(e) => handlePropertyChange(e.target.value)}
                    wrapperClassName="w-full"
                    className="rounded-lg py-2.5 pl-9 text-xs"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.area})
                      </option>
                    ))}
                  </StyledSelect>
                </div>
              </div>

              {selectedProperty.units.length > 0 && (
                <div>
                  <label className="micro-label text-[9px] text-onyx/60">Unit Layout</label>
                  <StyledSelect
                    value={selectedUnit?.type ?? ""}
                    onChange={(e) => handleUnitChange(e.target.value)}
                    wrapperClassName="mt-1.5 w-full"
                    className="rounded-lg py-2.5 text-xs"
                  >
                    {selectedProperty.units.map((u) => (
                      <option key={u.type} value={u.type}>
                        {u.label} — From {formatMYR(u.priceFrom)}
                      </option>
                    ))}
                  </StyledSelect>
                </div>
              )}

              <div className="flex flex-wrap gap-3 text-[11px] text-onyx/70">
                <span>Tenure: {selectedProperty.tenure}</span>
                <span>•</span>
                <span>Built-up: {effectiveSqFt.toLocaleString("en-MY")} sq.ft</span>
                {selectedUnit && selectedUnit.priceTo > selectedUnit.priceFrom && (
                  <>
                    <span>•</span>
                    <span>
                      Range: {formatMYR(selectedUnit.priceFrom)} – {formatMYR(selectedUnit.priceTo)}
                    </span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 pb-4 hairline-b sm:grid-cols-2">
              <div>
                <label className="micro-label text-[9px] text-onyx/60">Property Price (RM)</label>
                <input
                  type="number"
                  min={100000}
                  step={50000}
                  value={customPrice}
                  onChange={(e) => setCustomPrice(Number(e.target.value) || 0)}
                  className="mt-1.5 w-full rounded-lg bg-bone px-3 py-2 text-xs tabular-nums text-onyx hairline-border focus:outline-none focus:ring-1 focus:ring-oxblood"
                />
              </div>
              <div>
                <label className="micro-label text-[9px] text-onyx/60">Built-up Area (sq.ft)</label>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={customSqFt}
                  onChange={(e) => setCustomSqFt(Number(e.target.value) || 0)}
                  className="mt-1.5 w-full rounded-lg bg-bone px-3 py-2 text-xs tabular-nums text-onyx hairline-border focus:outline-none focus:ring-1 focus:ring-oxblood"
                />
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs">
                <span className="micro-label text-[9px] text-onyx/65">Downpayment</span>
                <span className="font-medium tabular-nums text-onyx">
                  {downpaymentPct}% ({formatMYR(result.downpaymentAmount)})
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={downpaymentPct}
                onChange={(e) => setDownpaymentPct(Number(e.target.value))}
                className="mt-2 w-full accent-oxblood"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="micro-label text-[9px] text-onyx/65">Interest Rate (p.a.)</span>
                <span className="font-medium tabular-nums text-onyx">
                  {interestRatePct.toFixed(2)}%
                </span>
              </div>
              <input
                type="range"
                min={2.5}
                max={7.5}
                step={0.1}
                value={interestRatePct}
                onChange={(e) => setInterestRatePct(Number(e.target.value))}
                className="mt-2 w-full accent-oxblood"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="micro-label text-[9px] text-onyx/65">Loan Tenure</span>
                <span className="font-medium tabular-nums text-onyx">{tenureYears} Years</span>
              </div>
              <input
                type="range"
                min={5}
                max={35}
                step={5}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value))}
                className="mt-2 w-full accent-oxblood"
              />
            </div>
          </div>

          {/* LINK ESTIMATE TO AN ACTIVE CLIENT */}
          {activeDeals.length > 0 && (
            <div className="space-y-3 pt-4 hairline-t">
              <label className="block micro-label text-[9px] text-oxblood">
                Attach or Send Estimate to Client
              </label>
              <StyledSelect
                value={targetDealId}
                onChange={(e) => setTargetDealId(e.target.value)}
                wrapperClassName="w-full"
                className="rounded-lg py-2.5 text-xs"
              >
                <option value="">Select active client / deal…</option>
                {activeDeals.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.buyer} — {d.property}
                  </option>
                ))}
              </StyledSelect>

              {targetDealId && (
                <div className="flex flex-wrap gap-2">
                  {onSaveToClientNote && (
                    <button
                      type="button"
                      disabled={savingNote}
                      onClick={handleSaveToClient}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-oxblood px-3.5 py-2.5 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-55"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {savingNote ? "Saving Note…" : "Save to Client Notes"}
                    </button>
                  )}
                  {clientWhatsAppHref && (
                    <a
                      href={clientWhatsAppHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-bone px-3.5 py-2.5 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Send on WhatsApp
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: BREAKDOWN */}
        <div className="flex flex-col justify-between rounded-xl bg-mahogany p-6 text-[#E8DED2] shadow-editorial lg:col-span-6">
          <div>
            <div className="flex items-center justify-between border-b border-taupe/20 pb-4">
              <div>
                <span className="micro-label text-[9px] text-taupe">Estimated Monthly Payment</span>
                <p className="mt-1 font-serif text-4xl tabular-nums">
                  {formatMYR(result.monthlyInstallment)}
                  <span className="text-sm font-sans text-taupe"> / mo</span>
                </p>
              </div>
              <Calculator className="h-7 w-7 text-taupe/60" aria-hidden />
            </div>

            <dl className="mt-5 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-taupe/80">Property Price</dt>
                <dd className="font-medium tabular-nums">{formatMYR(result.price)}</dd>
              </div>
              {result.pricePerSqFt !== null && (
                <div className="flex justify-between">
                  <dt className="text-taupe/80">Price per sq.ft</dt>
                  <dd className="font-medium tabular-nums">{formatMYR(result.pricePerSqFt)} / sq.ft</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-taupe/80">Loan Principal ({100 - downpaymentPct}%)</dt>
                <dd className="font-medium tabular-nums">{formatMYR(result.loanAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-taupe/80">Total Interest ({tenureYears} yrs)</dt>
                <dd className="font-medium tabular-nums">{formatMYR(result.totalInterest)}</dd>
              </div>
              <div className="my-2 flex justify-between border-t border-taupe/15 pt-2.5">
                <dt className="text-taupe/80">Est. MOT Stamp Duty</dt>
                <dd className="font-medium tabular-nums">{formatMYR(result.motStampDuty)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-taupe/80">Loan Agreement Stamp Duty (0.5%)</dt>
                <dd className="font-medium tabular-nums">{formatMYR(result.loanStampDuty)}</dd>
              </div>
              <div className="flex justify-between font-medium text-[#E8DED2]">
                <dt>Total Upfront Cash (DP + Stamp Duties)</dt>
                <dd className="tabular-nums">{formatMYR(result.totalUpfrontCash)}</dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-taupe/15 pt-2.5">
                <dt className="text-taupe/80">Min. Recommended Gross Income (33% DSR)</dt>
                <dd className="font-medium tabular-nums">{formatMYR(result.recommendedMinIncome)} / mo</dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#E8DED2] px-4 py-2.5 micro-label text-[10px] text-mahogany transition hover:bg-bone"
          >
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
            {copied ? "Copied Client Summary" : "Copy Client Summary"}
          </button>
        </div>
      </div>
    </section>
  );
}
