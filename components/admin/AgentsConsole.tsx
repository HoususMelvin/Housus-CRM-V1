'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { StyledSelect } from '@/components/ui/StyledSelect';
import { createInvite, updateAgentRoleOrStatus } from '@/lib/actions/admin';
import type { ProfileStatus, Role } from '@/lib/types';

type AgentRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: ProfileStatus;
  ren_number: string | null;
  active_leads_count: number;
  follow_ups_due_count: number;
  last_activity_at: string | null;
};

function formatShortDate(iso: string | null): string {
  if (!iso) return 'No activity yet';
  return new Date(iso).toLocaleDateString('en-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

type InviteRow = {
  id: string;
  email: string;
  role: Role;
  status: string;
  token: string;
  created_at: string;
};

export function AgentsConsole({
  currentUserId,
  agents,
  invites,
}: {
  currentUserId: string;
  agents: AgentRow[];
  invites: InviteRow[];
}) {
  const router = useRouter();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('agent');
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setInviteLink(null);
    const res = await createInvite(inviteEmail, inviteRole);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    const url = `${window.location.origin}/auth/accept-invite?token=${res.token}`;
    setInviteLink(url);
    setInviteEmail('');
    setFeedback('Invite created. Share the link below with the advisor.');
    router.refresh();
  }

  async function handleRoleStatusChange(id: string, role: Role, status: ProfileStatus) {
    setBusyId(id);
    setFeedback(null);
    const res = await updateAgentRoleOrStatus(id, role, status);
    setBusyId(null);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    setFeedback('Advisor account updated.');
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="micro-label text-oxblood">Team Management</span>
        <h1 className="mt-1 font-serif text-3xl text-onyx">Advisors &amp; Invites</h1>
      </div>

      {feedback && (
        <div className="rounded-lg bg-alabaster px-4 py-3 text-xs text-onyx hairline-border">{feedback}</div>
      )}

      {/* Invite Generator */}
      <form onSubmit={handleInvite} className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
        <h2 className="font-serif text-xl text-onyx">Send Advisor Invite</h2>
        <p className="mt-1 text-xs text-onyx/65">Generate a single-use onboarding link for a new advisor, team lead, or admin.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="advisor@housus.co"
            className="flex-1 rounded-lg bg-bone/70 px-3.5 py-2.5 text-xs text-onyx hairline-border focus:border-oxblood focus:outline-none"
          />
          <StyledSelect
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as Role)}
            className="bg-bone/70 py-2.5"
          >
            <option value="agent">Agent</option>
            <option value="team_lead">Team Lead</option>
            <option value="admin">Admin</option>
          </StyledSelect>
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-oxblood px-5 py-2.5 micro-label text-[10px] text-[#E8DED2] transition hover:bg-mahogany"
          >
            Generate Invite Link
          </button>
        </div>

        {inviteLink && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-bone p-3 text-xs hairline-border">
            <code className="break-all text-onyx">{inviteLink}</code>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(inviteLink)}
              className="cursor-pointer micro-label text-[9px] text-oxblood hover:underline"
            >
              Copy Link
            </button>
          </div>
        )}
      </form>

      {/* Roster Table */}
      <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
        <div className="px-6 py-4 hairline-b">
          <h2 className="font-serif text-xl text-onyx">Advisor Roster ({agents.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-bone/50 text-onyx/65 hairline-b">
                <th className="px-5 py-3 micro-label text-[9px]">Name</th>
                <th className="px-5 py-3 micro-label text-[9px]">Email</th>
                <th className="px-5 py-3 micro-label text-[9px]">REN</th>
                <th className="px-5 py-3 micro-label text-[9px]">Active Leads</th>
                <th className="px-5 py-3 micro-label text-[9px]">Follow-Ups Due</th>
                <th className="px-5 py-3 micro-label text-[9px]">Last Activity</th>
                <th className="px-5 py-3 micro-label text-[9px]">Role</th>
                <th className="px-5 py-3 micro-label text-[9px]">Routing Status</th>
                <th className="px-5 py-3 micro-label text-[9px]">Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {agents.map((a) => {
                const isOtherAdmin = a.role === 'admin' && a.id !== currentUserId;
                const lockedTitle = isOtherAdmin ? 'Admins cannot change another admin’s role or status' : undefined;
                return (
                <tr key={a.id} className="hover:bg-bone/45">
                  <td className="px-5 py-3.5 font-medium text-onyx">
                    <Link href={`/admin/agents/${a.id}`} className="hover:text-oxblood hover:underline">
                      {a.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-onyx/75">{a.email}</td>
                  <td className="px-5 py-3.5 text-onyx/75">{a.ren_number ?? '—'}</td>
                  <td className="px-5 py-3.5 tabular-nums font-medium text-onyx">{a.active_leads_count}</td>
                  <td className="px-5 py-3.5 tabular-nums">
                    {a.follow_ups_due_count > 0 ? (
                      <span className="inline-flex rounded-full bg-oxblood/12 px-2.5 py-0.5 font-medium text-oxblood">
                        {a.follow_ups_due_count} due
                      </span>
                    ) : (
                      <span className="text-onyx/55">0</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-onyx/70">{formatShortDate(a.last_activity_at)}</td>
                  <td className="px-5 py-3.5" title={lockedTitle}>
                    <StyledSelect
                      disabled={busyId === a.id || isOtherAdmin}
                      value={a.role}
                      onChange={(e) => handleRoleStatusChange(a.id, e.target.value as Role, a.status)}
                    >
                      <option value="agent">Agent</option>
                      <option value="team_lead">Team Lead</option>
                      <option value="admin">Admin</option>
                    </StyledSelect>
                  </td>
                  <td className="px-5 py-3.5" title={lockedTitle}>
                    <StyledSelect
                      disabled={busyId === a.id || isOtherAdmin}
                      value={a.status}
                      onChange={(e) =>
                        handleRoleStatusChange(a.id, a.role, e.target.value as ProfileStatus)
                      }
                    >
                      <option value="active">Active (Receives Leads)</option>
                      <option value="unassigned">Unassigned (On Site Only)</option>
                      <option value="suspended">Inactive</option>
                    </StyledSelect>
                  </td>
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/admin/agents/${a.id}`}
                      className="micro-label text-[9px] text-oxblood hover:underline"
                    >
                      Inspect →
                    </Link>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Invites */}
      {invites.length > 0 && (
        <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
          <div className="px-6 py-4 hairline-b">
            <h2 className="font-serif text-xl text-onyx">Recent Invites</h2>
          </div>
          <div className="divide-y divide-line">
            {invites.map((inv) => (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-xs">
                <div>
                  <span className="font-medium text-onyx">{inv.email}</span>
                  <span className="ml-2 text-onyx/60">({inv.role})</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-bone px-2.5 py-1 micro-label text-[9px] text-onyx hairline-border">
                    {inv.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
