'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { StyledSelect } from '@/components/ui/StyledSelect';
import { updatePropertyAdmin } from '@/lib/actions/admin';

type PropertyRow = {
  id: string;
  title: string | null;
  area: string;
  price: number | null;
  status: 'available' | 'reserved' | 'sold';
  verification_status: 'pending' | 'verified' | 'rejected';
  is_exclusive: boolean;
  exclusive_agent_id: string | null;
};

type AgentOption = { id: string; name: string };

export function ListingsConsole({
  properties,
  agents,
}: {
  properties: PropertyRow[];
  agents: AgentOption[];
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function saveRow(p: PropertyRow, patch: Partial<PropertyRow>) {
    const next = { ...p, ...patch };
    setBusyId(p.id);
    setFeedback(null);
    const res = await updatePropertyAdmin(p.id, {
      verification_status: next.verification_status,
      status: next.status,
      is_exclusive: next.is_exclusive,
      exclusive_agent_id: next.exclusive_agent_id,
    });
    setBusyId(null);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    setFeedback(`Updated "${p.title ?? p.area}".`);
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="micro-label text-oxblood">Portfolio Governance</span>
        <h1 className="mt-1 font-serif text-3xl text-onyx">Exclusive Listings &amp; Verification</h1>
      </div>

      {feedback && (
        <div className="rounded-lg bg-alabaster px-4 py-3 text-xs text-onyx hairline-border">{feedback}</div>
      )}

      <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-bone/50 text-onyx/65 hairline-b">
                <th className="px-5 py-3 micro-label text-[9px]">Property</th>
                <th className="px-5 py-3 micro-label text-[9px]">Area</th>
                <th className="px-5 py-3 micro-label text-[9px]">Status</th>
                <th className="px-5 py-3 micro-label text-[9px]">Verification</th>
                <th className="px-5 py-3 micro-label text-[9px]">Exclusive</th>
                <th className="px-5 py-3 micro-label text-[9px]">Exclusive Advisor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {properties.map((p) => (
                <tr key={p.id} className="hover:bg-bone/45">
                  <td className="px-5 py-3.5 font-medium text-onyx">{p.title ?? 'Untitled Listing'}</td>
                  <td className="px-5 py-3.5 text-onyx/75">{p.area}</td>
                  <td className="px-5 py-3.5">
                    <StyledSelect
                      disabled={busyId === p.id}
                      value={p.status}
                      onChange={(e) => saveRow(p, { status: e.target.value as PropertyRow['status'] })}
                    >
                      <option value="available">Available</option>
                      <option value="reserved">Reserved</option>
                      <option value="sold">Sold</option>
                    </StyledSelect>
                  </td>
                  <td className="px-5 py-3.5">
                    <StyledSelect
                      disabled={busyId === p.id}
                      value={p.verification_status}
                      onChange={(e) =>
                        saveRow(p, { verification_status: e.target.value as PropertyRow['verification_status'] })
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </StyledSelect>
                  </td>
                  <td className="px-5 py-3.5">
                    <input
                      type="checkbox"
                      disabled={busyId === p.id}
                      checked={p.is_exclusive}
                      onChange={(e) =>
                        saveRow(p, {
                          is_exclusive: e.target.checked,
                          exclusive_agent_id: e.target.checked ? p.exclusive_agent_id ?? agents[0]?.id ?? null : null,
                        })
                      }
                      className="h-4 w-4 accent-oxblood"
                    />
                  </td>
                  <td className="px-5 py-3.5">
                    <StyledSelect
                      disabled={busyId === p.id || !p.is_exclusive}
                      value={p.exclusive_agent_id ?? ''}
                      onChange={(e) => saveRow(p, { exclusive_agent_id: e.target.value || null })}
                    >
                      <option value="">None</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </StyledSelect>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
