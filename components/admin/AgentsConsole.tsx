'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, Search, X } from 'lucide-react';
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

type RosterFilter = 'all' | 'active' | 'follow-ups' | 'unassigned' | 'admin';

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
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<RosterFilter>('all');

  function notify(msg: string) {
    setFeedback(msg);
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setInviteLink(null);
    const res = await createInvite(inviteEmail, inviteRole);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    const url = `${window.location.origin}/auth/accept-invite?token=${res.token}`;
    setInviteLink(url);
    setInviteEmail('');
    notify('Invite created. Share the link below with the advisor.');
    router.refresh();
  }

  async function handleRoleStatusChange(id: string, role: Role, status: ProfileStatus) {
    setBusyId(id);
    setFeedback(null);
    const res = await updateAgentRoleOrStatus(id, role, status);
    setBusyId(null);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    notify('Advisor account updated.');
    router.refresh();
  }

  async function handleCopyInviteToken(token: string, email: string) {
    const url = `${window.location.origin}/auth/accept-invite?token=${token}`;
    try {
      await navigator.clipboard.writeText(url);
      notify(`Copied onboarding link for ${email}.`);
    } catch {
      notify(url);
    }
  }

  const filteredAgents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return agents.filter((a) => {
      if (filter === 'active' && a.status !== 'active') return false;
      if (filter === 'follow-ups' && a.follow_ups_due_count === 0) return false;
      if (filter === 'unassigned' && a.status !== 'unassigned') return false;
      if (filter === 'admin' && a.role !== 'admin') return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (a.ren_number ?? '').toLowerCase().includes(q) ||
        (a.phone ?? '').toLowerCase().includes(q)
      );
    });
  }, [agents, searchQuery, filter]);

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
        <p className="mt-1 text-xs text-onyx/65">
          Generate a single-use onboarding link for a new advisor, team lead, or admin.
        </p>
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
              onClick={() => {
                navigator.clipboard?.writeText(inviteLink);
                notify('Invite link copied to clipboard.');
              }}
              className="cursor-pointer micro-label text-[9px] text-oxblood hover:underline"
            >
              Copy Link
            </button>
          </div>
        )}
      </form>

      {/* Roster Search & Filters + Table / Mobile Cards */}
      <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
        <div className="flex flex-col gap-3 px-6 py-4 hairline-b lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-serif text-xl text-onyx">
              Advisor Roster ({filteredAgents.length}
              {filteredAgents.length !== agents.length ? ` of ${agents.length}` : ''})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[210px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-onyx/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, REN..."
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

            {(
              [
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active Routing' },
                { id: 'follow-ups', label: 'Follow-Ups Due' },
                { id: 'unassigned', label: 'On Site Only' },
                { id: 'admin', label: 'Admins' },
              ] as { id: RosterFilter; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setFilter(p.id)}
                className={`cursor-pointer rounded-full px-3 py-1.5 micro-label text-[8px] hairline-border transition ${
                  filter === p.id
                    ? 'bg-mahogany text-[#E8DED2]'
                    : 'bg-bone text-onyx/70 hover:text-oxblood'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* MOBILE STACKED ADVISOR CARDS (< md) */}
        <div className="divide-y divide-line md:hidden">
          {filteredAgents.length === 0 ? (
            <p className="px-6 py-8 text-center text-xs text-onyx/55">No advisors match your filter.</p>
          ) : (
            filteredAgents.map((a) => {
              const isOtherAdmin = a.role === 'admin' && a.id !== currentUserId;
              return (
                <div key={a.id} className="space-y-3 p-5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/admin/agents/${a.id}`}
                        className="font-serif text-lg font-medium text-onyx hover:text-oxblood hover:underline"
                      >
                        {a.name}
                      </Link>
                      <p className="text-onyx/65">{a.email}</p>
                      {a.ren_number && <p className="text-[11px] text-onyx/55">{a.ren_number}</p>}
                    </div>
                    <Link
                      href={`/admin/agents/${a.id}`}
                      className="rounded-lg bg-bone px-3 py-1.5 micro-label text-[8px] text-oxblood hairline-border"
                    >
                      Inspect →
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/admin/agents/${a.id}#active-leads`}
                      className="rounded-full bg-bone px-2.5 py-0.5 text-[11px] text-onyx hairline-border"
                    >
                      {a.active_leads_count} active leads
                    </Link>
                    {a.follow_ups_due_count > 0 && (
                      <Link
                        href={`/admin/agents/${a.id}#follow-ups`}
                        className="rounded-full bg-oxblood/12 px-2.5 py-0.5 text-[11px] font-medium text-oxblood"
                      >
                        {a.follow_ups_due_count} follow-ups due
                      </Link>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                    <StyledSelect
                      disabled={busyId === a.id || isOtherAdmin}
                      value={a.role}
                      wrapperClassName="w-full"
                      onChange={(e) => handleRoleStatusChange(a.id, e.target.value as Role, a.status)}
                    >
                      <option value="agent">Agent</option>
                      <option value="team_lead">Team Lead</option>
                      <option value="admin">Admin</option>
                    </StyledSelect>
                    <StyledSelect
                      disabled={busyId === a.id || isOtherAdmin}
                      value={a.status}
                      wrapperClassName="w-full"
                      onChange={(e) =>
                        handleRoleStatusChange(a.id, a.role, e.target.value as ProfileStatus)
                      }
                    >
                      <option value="active">Active (Receives Leads)</option>
                      <option value="unassigned">Unassigned (On Site Only)</option>
                      <option value="suspended">Inactive</option>
                    </StyledSelect>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* DESKTOP TABLE (md+) */}
        <div className="hidden overflow-x-auto md:block">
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
              {filteredAgents.map((a) => {
                const isOtherAdmin = a.role === 'admin' && a.id !== currentUserId;
                const lockedTitle = isOtherAdmin
                  ? 'Admins cannot change another admin’s role or status'
                  : undefined;
                return (
                  <tr key={a.id} className="hover:bg-bone/45">
                    <td className="px-5 py-3.5 font-medium text-onyx">
                      <Link href={`/admin/agents/${a.id}`} className="hover:text-oxblood hover:underline">
                        {a.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-onyx/75">{a.email}</td>
                    <td className="px-5 py-3.5 text-onyx/75">{a.ren_number ?? '—'}</td>
                    <td className="px-5 py-3.5 tabular-nums font-medium">
                      <Link
                        href={`/admin/agents/${a.id}#active-leads`}
                        className="text-onyx hover:text-oxblood hover:underline"
                      >
                        {a.active_leads_count}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      {a.follow_ups_due_count > 0 ? (
                        <Link
                          href={`/admin/agents/${a.id}#follow-ups`}
                          className="inline-flex rounded-full bg-oxblood/12 px-2.5 py-0.5 font-medium text-oxblood hover:bg-oxblood/20"
                        >
                          {a.follow_ups_due_count} due →
                        </Link>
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
                        className="whitespace-nowrap micro-label text-[9px] text-oxblood hover:underline"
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

      {/* Recent Invites */}
      {invites.length > 0 && (
        <div className="overflow-hidden rounded-xl bg-alabaster/95 shadow-editorial hairline-border">
          <div className="px-6 py-4 hairline-b">
            <h2 className="font-serif text-xl text-onyx">Recent Invites ({invites.length})</h2>
          </div>
          <div className="divide-y divide-line">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-xs"
              >
                <div>
                  <span className="font-medium text-onyx">{inv.email}</span>
                  <span className="ml-2 text-onyx/60">({inv.role})</span>
                  <span className="ml-2 text-[11px] text-onyx/45">
                    · Sent {formatShortDate(inv.created_at)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {inv.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleCopyInviteToken(inv.token, inv.email)}
                      className="inline-flex cursor-pointer items-center gap-1 micro-label text-[8px] text-oxblood hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      Copy Link
                    </button>
                  )}
                  <span className="rounded-full bg-bone px-2.5 py-1 micro-label text-[9px] text-onyx hairline-border">
                    {inv.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
