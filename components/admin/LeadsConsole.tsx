'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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

  async function handleAssign(reqId: string) {
    const agentId = selectedAgent[reqId] || activeAgents[0]?.id || '';
    const res = await assignPendingRequest(reqId, agentId);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    setFeedback('Lead assigned and SLA clock started.');
    router.refresh();
  }

  async function handleCareerStatus(id: string, status: CareerRow['status']) {
    const res = await updateCareerApplicationStatus(id, status);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    setFeedback('Application status updated.');
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="micro-label text-oxblood">Triage &amp; Recruitment</span>
        <h1 className="mt-1 font-serif text-3xl text-onyx">Unassigned Leads &amp; Career Applications</h1>
      </div>

      {feedback && (
        <div className="rounded-lg bg-alabaster px-4 py-3 text-xs text-onyx hairline-border">{feedback}</div>
      )}

      {/* Unassigned Leads */}
      <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
        <div className="px-6 py-4 hairline-b">
          <h2 className="font-serif text-xl text-onyx">Pending Assignment Queue ({pendingRequests.length})</h2>
        </div>
        {pendingRequests.length === 0 ? (
          <p className="px-6 py-6 text-xs text-onyx/60">No unassigned leads waiting right now.</p>
        ) : (
          <div className="divide-y divide-line">
            {pendingRequests.map((req) => (
              <div key={req.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs">
                <div>
                  <p className="font-medium text-onyx">{req.client_name ?? 'Website Visitor'}</p>
                  <p className="mt-0.5 text-onyx/65">
                    {req.transaction_type ?? 'general'} · {req.preferred_location ?? 'Unspecified area'} ·{' '}
                    {req.budget_range ?? 'No budget'} · {req.client_phone ?? 'No phone'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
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
          <h2 className="font-serif text-xl text-onyx">Career Applications ({applications.length})</h2>
        </div>
        {applications.length === 0 ? (
          <p className="px-6 py-6 text-xs text-onyx/60">No career applications received yet.</p>
        ) : (
          <div className="overflow-x-auto">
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
                {applications.map((app) => (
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
                      {[app.income ? `Income: ${app.income}` : null, app.team_size ? `Team: ${app.team_size}` : null]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StyledSelect
                        value={app.status}
                        onChange={(e) => handleCareerStatus(app.id, e.target.value as CareerRow['status'])}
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
        )}
      </div>
    </div>
  );
}
