'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { StyledSelect } from '@/components/ui/StyledSelect';
import { setPropertyAllocatedAgents, updatePropertyAdmin } from '@/lib/actions/admin';

type PropertyRow = {
  id: string;
  title: string | null;
  area: string;
  price: number | null;
  status: 'available' | 'reserved' | 'sold';
  verification_status: 'pending' | 'verified' | 'rejected';
  is_exclusive: boolean;
  exclusive_agent_id: string | null;
  allocated_agent_ids: string[];
};

type AgentOption = { id: string; name: string };

type ListingFilter = 'all' | 'exclusive' | 'pooled' | 'pending';

export function ListingsConsole({
  properties,
  agents,
}: {
  properties: PropertyRow[];
  agents: AgentOption[];
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<ListingFilter>('all');

  function notify(msg: string) {
    setFeedback(msg);
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }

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
      notify(res.error);
      return;
    }
    notify(`Updated "${p.title ?? p.area}".`);
    router.refresh();
  }

  async function saveAllocations(p: PropertyRow, nextAgentIds: string[]) {
    setBusyId(p.id);
    setFeedback(null);
    const res = await setPropertyAllocatedAgents(p.id, nextAgentIds);
    setBusyId(null);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    notify(`Updated project advisor rotation pool for "${p.title ?? p.area}".`);
    router.refresh();
  }

  const agentNameById = new Map(agents.map((a) => [a.id, a.name]));

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return properties.filter((p) => {
      if (filter === 'exclusive' && !p.is_exclusive) return false;
      if (filter === 'pooled' && p.allocated_agent_ids.length === 0) return false;
      if (filter === 'pending' && p.verification_status !== 'pending') return false;
      if (!q) return true;
      return (p.title ?? '').toLowerCase().includes(q) || p.area.toLowerCase().includes(q);
    });
  }, [properties, searchQuery, filter]);

  return (
    <div className="space-y-8">
      <div>
        <span className="micro-label text-oxblood">Portfolio Governance</span>
        <h1 className="mt-1 font-serif text-3xl text-onyx">Listings &amp; Project Agent Allocation</h1>
        <p className="mt-1.5 text-xs text-onyx/65">
          Routing priority: Exclusive Advisor → Project Rotation Pool → Area Coverage Rotation.
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg bg-alabaster px-4 py-3 text-xs text-onyx hairline-border">{feedback}</div>
      )}

      <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
        <div className="flex flex-col gap-3 px-6 py-4 hairline-b lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-onyx/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search property or enclave..."
              className="w-full rounded-lg bg-bone/70 py-2 pl-9 pr-7 text-xs text-onyx hairline-border focus:border-oxblood focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-onyx/45 hover:text-onyx"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `All (${properties.length})` },
                { id: 'exclusive', label: 'Exclusive' },
                { id: 'pooled', label: 'With Rotation Pool' },
                { id: 'pending', label: 'Pending Verify' },
              ] as { id: ListingFilter; label: string }[]
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilter(pill.id)}
                className={`cursor-pointer rounded-full px-3 py-1.5 micro-label text-[8px] hairline-border transition ${
                  filter === pill.id
                    ? 'bg-mahogany text-[#E8DED2]'
                    : 'bg-bone text-onyx/70 hover:text-oxblood'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* MOBILE STACKED LISTING CARDS (< md) */}
        <div className="divide-y divide-line md:hidden">
          {filteredProperties.map((p) => {
            const availableToAdd = agents.filter((a) => !p.allocated_agent_ids.includes(a.id));
            return (
              <div key={p.id} className="space-y-3 p-5 text-xs">
                <div>
                  <h3 className="font-serif text-lg font-medium text-onyx">
                    {p.title ?? 'Untitled Listing'}
                  </h3>
                  <p className="text-onyx/65">{p.area}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <StyledSelect
                    disabled={busyId === p.id}
                    value={p.status}
                    wrapperClassName="w-full"
                    onChange={(e) => saveRow(p, { status: e.target.value as PropertyRow['status'] })}
                  >
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="sold">Sold</option>
                  </StyledSelect>

                  <StyledSelect
                    disabled={busyId === p.id}
                    value={p.verification_status}
                    wrapperClassName="w-full"
                    onChange={(e) =>
                      saveRow(p, {
                        verification_status: e.target.value as PropertyRow['verification_status'],
                      })
                    }
                  >
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </StyledSelect>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-onyx">
                    <input
                      type="checkbox"
                      disabled={busyId === p.id}
                      checked={p.is_exclusive}
                      onChange={(e) =>
                        saveRow(p, {
                          is_exclusive: e.target.checked,
                          exclusive_agent_id: e.target.checked
                            ? p.exclusive_agent_id ?? agents[0]?.id ?? null
                            : null,
                        })
                      }
                      className="h-4 w-4 accent-oxblood"
                    />
                    Exclusive Mandate
                  </label>
                  {p.is_exclusive && (
                    <StyledSelect
                      disabled={busyId === p.id}
                      value={p.exclusive_agent_id ?? ''}
                      wrapperClassName="flex-1"
                      onChange={(e) => saveRow(p, { exclusive_agent_id: e.target.value || null })}
                    >
                      <option value="">None</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </StyledSelect>
                  )}
                </div>

                <div className="space-y-2 pt-2 hairline-t">
                  <span className="block micro-label text-[8px] text-onyx/60">
                    Project Rotation Pool
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {p.allocated_agent_ids.map((aid) => (
                      <span
                        key={aid}
                        className="inline-flex items-center gap-1 rounded-full bg-bone px-2.5 py-0.5 text-[11px] text-onyx hairline-border"
                      >
                        <span>{agentNameById.get(aid) ?? 'Advisor'}</span>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() =>
                            saveAllocations(
                              p,
                              p.allocated_agent_ids.filter((id) => id !== aid),
                            )
                          }
                          aria-label={`Remove ${agentNameById.get(aid) ?? 'advisor'}`}
                          className="cursor-pointer text-onyx/50 hover:text-oxblood"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    {availableToAdd.length > 0 && (
                      <StyledSelect
                        disabled={busyId === p.id}
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            saveAllocations(p, [...p.allocated_agent_ids, e.target.value]);
                          }
                        }}
                        className="py-1.5 text-[11px]"
                      >
                        <option value="">+ Add advisor</option>
                        {availableToAdd.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </StyledSelect>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* DESKTOP TABLE (md+) */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-bone/50 text-onyx/65 hairline-b">
                <th className="px-5 py-3 micro-label text-[9px]">Property</th>
                <th className="px-5 py-3 micro-label text-[9px]">Area</th>
                <th className="px-5 py-3 micro-label text-[9px]">Status</th>
                <th className="px-5 py-3 micro-label text-[9px]">Verification</th>
                <th className="px-5 py-3 micro-label text-[9px]">Exclusive</th>
                <th className="px-5 py-3 micro-label text-[9px]">Exclusive Advisor</th>
                <th className="px-5 py-3 micro-label text-[9px]">Project Rotation Pool</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredProperties.map((p) => {
                const availableToAdd = agents.filter((a) => !p.allocated_agent_ids.includes(a.id));
                return (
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
                          saveRow(p, {
                            verification_status: e.target.value as PropertyRow['verification_status'],
                          })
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
                            exclusive_agent_id: e.target.checked
                              ? p.exclusive_agent_id ?? agents[0]?.id ?? null
                              : null,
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
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {p.allocated_agent_ids.map((aid) => (
                          <span
                            key={aid}
                            className="inline-flex items-center gap-1 rounded-full bg-bone px-2.5 py-0.5 text-[11px] text-onyx hairline-border"
                          >
                            <span>{agentNameById.get(aid) ?? 'Advisor'}</span>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() =>
                                saveAllocations(
                                  p,
                                  p.allocated_agent_ids.filter((id) => id !== aid),
                                )
                              }
                              aria-label={`Remove ${agentNameById.get(aid) ?? 'advisor'} from ${p.title ?? 'project'}`}
                              className="cursor-pointer text-onyx/50 hover:text-oxblood disabled:opacity-40"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                        {availableToAdd.length > 0 && (
                          <StyledSelect
                            disabled={busyId === p.id}
                            value=""
                            onChange={(e) => {
                              if (e.target.value) {
                                saveAllocations(p, [...p.allocated_agent_ids, e.target.value]);
                              }
                            }}
                            className="py-1.5 text-[11px]"
                          >
                            <option value="">+ Add advisor</option>
                            {availableToAdd.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                          </StyledSelect>
                        )}
                        {p.allocated_agent_ids.length === 0 && availableToAdd.length === 0 && (
                          <span className="text-onyx/45">No active advisors</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Editorial Toast */}
      <div
        className={`pointer-events-none fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border border-taupe/30 bg-mahogany px-5 py-4 text-[#E8DED2] shadow-2xl transition-all duration-300 ${
          toast ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0'
        }`}
      >
        <p className="text-xs leading-relaxed">{toast}</p>
      </div>
    </div>
  );
}
