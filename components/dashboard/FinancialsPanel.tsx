'use client';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { updateTransactionFinancials } from '@/lib/actions/transaction-workspace';

function formatRM(n: number): string {
  return `RM ${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function FinancialsPanel({ transactionId, dealValue: initialDealValue, commissionRate: initialCommissionRate, agentSplitPct }: {
  transactionId: string;
  dealValue: number | null;
  commissionRate: number | null;
  agentSplitPct: number;
}) {
  const [dealValue, setDealValue] = useState(initialDealValue?.toString() ?? '');
  const [commissionRate, setCommissionRate] = useState(initialCommissionRate?.toString() ?? '');

  function save() {
    updateTransactionFinancials(transactionId, dealValue ? Number(dealValue) : null, commissionRate ? Number(commissionRate) : null);
  }

  const grossCommission = dealValue && commissionRate ? (Number(dealValue) * Number(commissionRate)) / 100 : null;

  return (
    <div className="rounded-md border border-stone p-5">
      <div className="flex items-center justify-between py-1.5 text-sm">
        <span className="text-navy/60">Sale price</span>
        <Input
          value={dealValue}
          onChange={(e) => setDealValue(e.target.value)}
          onBlur={save}
          placeholder="RM"
          className="w-36 py-1.5 text-right"
        />
      </div>
      <div className="flex items-center justify-between py-1.5 text-sm">
        <span className="text-navy/60">Commission rate (%)</span>
        <Input
          value={commissionRate}
          onChange={(e) => setCommissionRate(e.target.value)}
          onBlur={save}
          placeholder="e.g. 2.0"
          className="w-36 py-1.5 text-right"
        />
      </div>
      <div className="mt-1 h-px bg-stone" />
      <div className="flex items-center justify-between py-1.5 pt-3 text-sm text-navy">
        <span className="text-navy/60">Gross commission</span>
        <span>{grossCommission !== null ? formatRM(grossCommission) : '—'}</span>
      </div>
      <div className="flex items-center justify-between py-1.5 text-sm text-navy">
        <span className="text-navy/60">Agent split ({Math.round(agentSplitPct * 100)}%)</span>
        <span>{grossCommission !== null ? formatRM(grossCommission * agentSplitPct) : '—'}</span>
      </div>
      <div className="flex items-center justify-between py-1.5 text-sm text-navy">
        <span className="text-navy/60">Team Lead split ({Math.round((1 - agentSplitPct) * 100)}%)</span>
        <span>{grossCommission !== null ? formatRM(grossCommission * (1 - agentSplitPct)) : '—'}</span>
      </div>
    </div>
  );
}
