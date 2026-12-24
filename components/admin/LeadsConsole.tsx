'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { StyledSelect } from '@/components/ui/StyledSelect';
import { assignPendingRequest, updateCareerApplicationStatus } from '@/lib/actions/admin';

type PendingRequestRow = {
  id: string;
  client_name: string | null;
  client_phone: string | null;
  transaction_type: string | null;
  preferred_location: string | null;
  budget_range: string | null;
  created_at: string;
};

type CareerRow = {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  state: string;
  income: string | null;
  team_size: string | null;
  status: 'new' | 'reviewing' | 'contacted' | 'archived';
  created_at: string;
};

type ActiveAgent = { id: string; name: string };

export function LeadsConsole({
  pendingRequests,
  activeAgents,
  applications,
}: {
  pendingRequests: PendingRequestRow[];
  activeAgents: ActiveAgent[];
  applications: CareerRow[];
}) {
  const router = useRouter();
  const [selectedAgent, setSelectedAgent] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  function notify(msg: string) {
    setFeedback(msg);
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }

  async function handleAssign(reqId: string) {
    const agentId = selectedAgent[reqId] || activeAgents[0]?.id || '';
    const res = await assignPendingRequest(reqId, agentId);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    notify('Lead assigned and SLA clock started.');
    router.refresh();
  }

  async function handleCareerStatus(id: string, status: CareerRow['status']) {
    const res = await updateCareerApplicationStatus(id, status);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    notify('Application status updated.');
    router.refresh();
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredPending = useMemo(
    () =>
      !q
        ? pendingRequests
        : pendingRequests.filter(
            (r) =>
              (r.client_name ?? '').toLowerCase().includes(q) ||
              (r.preferred_location ?? '').toLowerCase().includes(q) ||
              (r.client_phone ?? '').toLowerCase().includes(q),
          ),
    [pendingRequests, q],
  );

  const filteredApps = useMemo(
    () =>
      !q
        ? applications
        : applications.filter(
            (a) =>
              `${a.first_name} ${a.last_name}`.toLowerCase().includes(q) ||
              a.email.toLowerCase().includes(q) ||
              a.state.toLowerCase().includes(q),
          ),
    [applications, q],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="micro-label text-oxblood">Triage &amp; Recruitment</span>
          <h1 className="mt-1 font-serif text-3xl text-onyx">
            Unassigned Leads &amp; Career Applications
          </h1>
        </div>

        {(pendingRequests.length > 0 || applications.length > 0) && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-onyx/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter leads or applicants..."
              className="w-full rounded-lg bg-alabaster py-2 pl-9 pr-7 text-xs text-onyx hairline-border focus:border-oxblood focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-onyx/45 hover:text-onyx"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {feedback && (
        <div className="rounded-lg bg-alabaster px-4 py-3 text-xs text-onyx hairline-border">{feedback}</div>
      )}

      {/* Unassigned Leads */}
      <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
        <div className="px-6 py-4 hairline-b">
          <h2 className="font-serif text-xl text-onyx">
            Pending Assignment Queue ({filteredPending.length})
          </h2>
        </div>
        {filteredPending.length === 0 ? (
          <p className="px-6 py-6 text-xs text-onyx/60">No unassigned leads waiting right now.</p>
        ) : (
          <div className="divide-y divide-line">
            {filteredPending.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs"
              >
                <div>
                  <p className="font-medium text-onyx">{req.client_name ?? 'Website Visitor'}</p>
                  <p className="mt-0.5 text-onyx/65">
                    {req.transaction_type ?? 'general'} · {req.preferred_location ?? 'Unspecified area'} ·{' '}
                    {req.budget_range ?? 'No budget'} · {req.client_phone ?? 'No phone'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StyledSelect
                    value={selectedAgent[req.id] ?? activeAgents[0]?.id ?? ''}
                    onChange={(e) => setSelectedAgent((prev) => ({ ...prev, [req.id]: e.target.value }))}
                  >
                    {activeAgents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </StyledSelect>
                  <button
                    type="button"
                    onClick={() => handleAssign(req.id)}
                    className="cursor-pointer rounded-md bg-oxblood px-3.5 py-2 micro-label text-[9px] text-[#E8DED2] hover:bg-mahogany"
                  >
                    Assign
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Career Applications */}
      <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
        <div className="px-6 py-4 hairline-b">
          <h2 className="font-serif text-xl text-onyx">
            Career Applications ({filteredApps.length})
          </h2>
        </div>
        {filteredApps.length === 0 ? (
          <p className="px-6 py-6 text-xs text-onyx/60">No career applications received yet.</p>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="divide-y divide-line md:hidden">
              {filteredApps.map((app) => (
                <div key={app.id} className="space-y-2.5 p-5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-serif text-base font-medium text-onyx">
                        {app.first_name} {app.last_name}
                      </p>
                      <p className="text-onyx/70">
                        {app.email} · {app.phone}
                      </p>
                      <p className="text-onyx/55">{app.state}</p>
                    </div>
                  </div>
                  <StyledSelect
                    value={app.status}
                    wrapperClassName="w-full"
                    onChange={(e) => handleCareerStatus(app.id, e.target.value as CareerRow['status'])}
                  >
                    <option value="new">New</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="contacted">Contacted</option>
                    <option value="archived">Archived</option>
                  </StyledSelect>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-bone/50 text-onyx/65 hairline-b">
                    <th className="px-5 py-3 micro-label text-[9px]">Applicant</th>
                    <th className="px-5 py-3 micro-label text-[9px]">Contact</th>
                    <th className="px-5 py-3 micro-label text-[9px]">Location</th>
                    <th className="px-5 py-3 micro-label text-[9px]">Details</th>
                    <th className="px-5 py-3 micro-label text-[9px]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-bone/45">
                      <td className="px-5 py-3.5 font-medium text-onyx">
                        {app.first_name} {app.last_name}
                      </td>
                      <td className="px-5 py-3.5 text-onyx/75">
                        <div>{app.email}</div>
                        <div>{app.phone}</div>
                      </td>
                      <td className="px-5 py-3.5 text-onyx/75">{app.state}</td>
                      <td className="px-5 py-3.5 text-onyx/75">
                        {[
                          app.income ? `Income: ${app.income}` : null,
                          app.team_size ? `Team: ${app.team_size}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <StyledSelect
                          value={app.status}
                          onChange={(e) =>
                            handleCareerStatus(app.id, e.target.value as CareerRow['status'])
                          }
                        >
                          <option value="new">New</option>
                          <option value="reviewing">Reviewing</option>
                          <option value="contacted">Contacted</option>
                          <option value="archived">Archived</option>
                        </StyledSelect>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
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
