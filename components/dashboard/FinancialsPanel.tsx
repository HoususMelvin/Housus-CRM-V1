'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { updateTransactionFinancials } from '@/lib/actions/transaction-workspace';

function formatRM(n: number): string {
  return `RM ${n.toLocaleString('en-MY', { maximumFractionDigits: 0 })}`;
}

export function FinancialsPanel({
  transactionId,
  dealValue: initialDealValue,
  commissionRate: initialCommissionRate,
  agentSplitPct,
}: {
  transactionId: string;
  dealValue: number | null;
  commissionRate: number | null;
  agentSplitPct: number;
}) {
  const router = useRouter();
  const [dealValue, setDealValue] = useState(initialDealValue?.toString() ?? '');
  const [commissionRate, setCommissionRate] = useState(initialCommissionRate?.toString() ?? '2');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    const parsedValue = dealValue.trim() ? Number(dealValue) : null;
    const parsedRate = commissionRate.trim() ? Number(commissionRate) : null;
    const res = await updateTransactionFinancials(transactionId, parsedValue, parsedRate);
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 2600);
  }

  const numericValue = Number(dealValue);
  const numericRate = Number(commissionRate);
  const grossCommission =
    dealValue.trim() && commissionRate.trim() && Number.isFinite(numericValue) && Number.isFinite(numericRate)
      ? (numericValue * numericRate) / 100
      : null;

  return (
    <form onSubmit={handleSave} className="space-y-4 rounded-xl bg-bone/55 p-5 hairline-border">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="deal-sale-price" className="block micro-label text-[9px] text-onyx/65">
            Sale / Rental Value (RM)
          </label>
          <input
            id="deal-sale-price"
            type="number"
            min={0}
            step="any"
            value={dealValue}
            onChange={(e) => {
              setDealValue(e.target.value);
              setSaved(false);
            }}
            placeholder="e.g. 4850000"
            className="mt-1.5 h-10 w-full rounded-lg bg-alabaster px-3.5 text-sm tabular-nums text-onyx hairline-border focus:border-oxblood focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="deal-commission-rate" className="block micro-label text-[9px] text-onyx/65">
            Agency Commission Rate (%)
          </label>
          <input
            id="deal-commission-rate"
            type="number"
            min={0}
            max={100}
            step="0.05"
            value={commissionRate}
            onChange={(e) => {
              setCommissionRate(e.target.value);
              setSaved(false);
            }}
            placeholder="e.g. 2.0"
            className="mt-1.5 h-10 w-full rounded-lg bg-alabaster px-3.5 text-sm tabular-nums text-onyx hairline-border focus:border-oxblood focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2 border-t border-line pt-3.5 text-xs">
        <div className="flex items-center justify-between text-onyx/80">
          <span>Gross Commission</span>
          <span className="font-serif text-base font-medium tabular-nums text-onyx">
            {grossCommission !== null ? formatRM(grossCommission) : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between text-onyx/75">
          <span>Advisor Share ({Math.round(agentSplitPct * 100)}%)</span>
          <span className="font-medium tabular-nums text-oxblood">
            {grossCommission !== null ? formatRM(grossCommission * agentSplitPct) : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between text-onyx/65">
          <span>Agency / Team Share ({Math.round((1 - agentSplitPct) * 100)}%)</span>
          <span className="tabular-nums text-onyx">
            {grossCommission !== null ? formatRM(grossCommission * (1 - agentSplitPct)) : '—'}
          </span>
        </div>
      </div>

      {error && <p className="text-xs text-oxblood">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="text-xs">
          {saved && (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
              <Check className="h-3.5 w-3.5" />
              Financials saved
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="cursor-pointer rounded-lg bg-oxblood px-4 py-2.5 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-55"
        >
          {saving ? 'Saving…' : 'Save Financials'}
        </button>
      </div>
    </form>
  );
}
