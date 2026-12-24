'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Archive,
  Bell,
  Calculator,
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  GitBranch,
  Home,
  Inbox,
  Mail,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  RotateCcw,
  Shield,
  User,
  Users,
  X,
} from 'lucide-react';
import logoBlownUp from '@/assets/logo-blown-up-transparent.png';
import { createClient } from '@/lib/supabase/client';
import { setTransactionArchived } from '@/lib/actions/transactions';
import { toMailtoHref, toTelHref, toWhatsAppHref } from '@/lib/contact-links';
import type { Role } from '@/lib/types';

export interface AgentShellProfile {
  name: string;
  initials: string;
  roleLabel: string;
  rawRole: Role;
  license: string;
  photoUrl: string | null;
}

const SIDEBAR_LINKS = [
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'Pipeline', href: '/dashboard/pipeline', icon: GitBranch },
  { label: 'Clients', href: '/dashboard/clients', icon: Users },
  { label: 'Calendar', href: '/dashboard/calendar', icon: CalendarDays },
  { label: 'Calculator', href: '/dashboard/calculator', icon: Calculator },
  { label: 'Incoming Requests', href: '/dashboard/requests', icon: Inbox },
  { label: 'Notifications', href: '/dashboard/notifications', icon: Bell },
  { label: 'Profile', href: '/dashboard/profile', icon: User },
] as const;

export function AgentDetailShell({
  profile,
  transactionId,
  activeView,
  clientName,
  clientPhone,
  clientEmail,
  subtitle,
  stage,
  temperature,
  isArchived,
  children,
}: {
  profile: AgentShellProfile;
  transactionId: string;
  activeView: 'client' | 'transaction';
  clientName: string;
  clientPhone: string | null;
  clientEmail: string | null;
  subtitle: string;
  stage: string;
  temperature?: 'hot' | 'warm' | 'cold' | null;
  isArchived: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [copiedTracker, setCopiedTracker] = useState(false);
  const [archiving, setArchiving] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  }

  async function handleToggleArchive() {
    setArchiving(true);
    const res = await setTransactionArchived(transactionId, !isArchived);
    setArchiving(false);
    if (res.ok) router.refresh();
  }

  async function handleCopyTracker() {
    const trackerUrl = `${window.location.origin}/track/${transactionId}`;
    try {
      await navigator.clipboard.writeText(trackerUrl);
      setCopiedTracker(true);
      setTimeout(() => setCopiedTracker(false), 2200);
    } catch {
      // Ignore clipboard failures on non-HTTPS origins
    }
  }

  const waHref = toWhatsAppHref(
    clientPhone,
    `Hi ${clientName.split(' ')[0]}, this is ${profile.name.split(' ')[0]} from Housus Real Estate.`,
  );
  const telHref = toTelHref(clientPhone);
  const mailHref = toMailtoHref(clientEmail, `Housus Real Estate — ${subtitle}`);
  const shortRef = `#${transactionId.slice(0, 6).toUpperCase()}`;

  return (
    <div className="paper-texture flex min-h-screen flex-col bg-bone text-onyx lg:flex-row">
      {/* MOBILE HEADER (Single sticky bar on mobile — no double-sticky overlap) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-taupe/20 bg-mahogany px-5 py-3 text-[#E8DED2] lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-3">
          <Image src={logoBlownUp} alt="Housus Real Estate" width={40} height={40} className="h-10 w-10 object-contain" />
          <span className="micro-label text-[10px] text-taupe">Agent Desk</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open Navigation"
          className="rounded-md border border-taupe/30 p-2 text-[#E8DED2] transition hover:bg-oxblood"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
      </header>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-onyx/60 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      {/* PERSISTENT LEFT SIDEBAR */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-72 shrink-0 flex-col justify-between overflow-hidden border-r border-taupe/20 bg-mahogany text-[#E8DED2] transition-all duration-300 ease-in-out lg:sticky lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${sidebarOpen ? 'lg:w-72 lg:opacity-100' : 'lg:w-0 lg:border-r-0 lg:opacity-0'}`}
      >
        <div>
          <div className="relative flex flex-col items-center border-b border-taupe/15 px-7 pb-6 pt-6 text-center">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close Navigation"
              className="absolute right-4 top-4 p-1 text-taupe hover:text-[#E8DED2] lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
            <Link href="/dashboard">
              <Image
                src={logoBlownUp}
                alt="Housus Real Estate"
                width={140}
                height={140}
                priority
                className="h-28 w-auto object-contain"
              />
            </Link>
            <div className="mt-2 h-px w-10 bg-taupe/35" />
            <span className="mt-2 text-[10px] uppercase tracking-[0.14em] text-taupe/80">
              Kuala Lumpur Agent Desk
            </span>
          </div>

          <nav className="space-y-1.5 px-4 py-6" aria-label="Agent CRM">
            {SIDEBAR_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive =
                (activeView === 'client' && item.href === '/dashboard/clients') ||
                (activeView === 'transaction' && item.href === '/dashboard/pipeline');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-4 py-3 transition-colors duration-200 ${
                    isActive
                      ? 'border border-taupe/25 bg-oxblood text-[#E8DED2]'
                      : 'text-taupe hover:bg-oxblood/40 hover:text-[#E8DED2]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="micro-label text-[11px] tracking-[0.15em]">{item.label}</span>
                  </div>
                  {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#E8DED2]" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-taupe/15 bg-onyx/25 p-5">
          <div className="flex items-center gap-3">
            {profile.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={profile.name}
                className="h-10 w-10 rounded-full border border-taupe/40 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-taupe/40 bg-oxblood font-serif text-base text-[#E8DED2]">
                {profile.initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate font-serif text-sm text-[#E8DED2]">{profile.name}</p>
              <p className="truncate text-[10px] text-taupe/75">{profile.license}</p>
            </div>
          </div>

          {profile.rawRole === 'admin' && (
            <Link
              href="/admin"
              className="mt-3 flex items-center justify-between rounded-lg border border-taupe/25 bg-oxblood/50 px-3 py-2 micro-label text-[8px] text-[#E8DED2] transition hover:bg-oxblood"
            >
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-3 w-3" />
                Switch to Admin Console
              </span>
              <span>→</span>
            </Link>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-taupe/15 pt-2.5">
            <span className="micro-label text-[8px] text-taupe/70">{profile.roleLabel}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="cursor-pointer micro-label text-[8px] text-taupe hover:text-[#E8DED2] hover:underline"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop-only sticky top bar (scrolls naturally on mobile to avoid double-sticky overlap) */}
        <div className="bg-bone/95 px-5 py-4 backdrop-blur-md hairline-b sm:px-8 lg:sticky lg:top-0 lg:z-20">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                className="hidden cursor-pointer rounded-lg bg-alabaster/85 p-2 text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood lg:inline-flex"
              >
                {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
              </button>
              <Link
                href={activeView === 'client' ? '/dashboard/clients' : '/dashboard/pipeline'}
                className="micro-label text-[9px] text-oxblood hover:underline"
              >
                ← Back to {activeView === 'client' ? 'Clients' : 'Pipeline'}
              </Link>
              <span className="text-taupe">•</span>
              <span className="micro-label text-[9px] text-onyx/55">Deal {shortRef}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyTracker}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-alabaster px-3 py-1.5 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
              >
                {copiedTracker ? <Check className="h-3.5 w-3.5 text-emerald-800" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedTracker ? 'Tracker Link Copied' : 'Copy Client Tracker'}
              </button>
              <Link
                href={`/track/${transactionId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-alabaster px-3 py-1.5 micro-label text-[9px] text-oxblood hairline-border transition hover:border-oxblood"
              >
                Client Tracker
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-5 py-7 sm:px-8">
          {/* UNIFIED CLIENT & DEAL HEADER CARD */}
          <section className="rounded-2xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="micro-label text-[9px] text-oxblood">Client &amp; Deal Workspace</span>
                  <span className="rounded-full bg-mahogany px-2.5 py-0.5 micro-label text-[8px] text-[#E8DED2]">
                    {stage}
                  </span>
                  {temperature && !isArchived && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 micro-label text-[8px] ${
                        temperature === 'hot'
                          ? 'bg-oxblood text-[#E8DED2]'
                          : temperature === 'warm'
                            ? 'bg-taupe/30 text-onyx'
                            : 'bg-bone text-onyx/70 hairline-border'
                      }`}
                    >
                      {temperature}
                    </span>
                  )}
                  {isArchived && (
                    <span className="rounded-full bg-onyx/15 px-2.5 py-0.5 micro-label text-[8px] text-onyx">
                      Archived / Lost
                    </span>
                  )}
                </div>
                <h1 className="mt-2 font-serif text-3xl text-onyx sm:text-4xl">{clientName}</h1>
                <p className="mt-1 text-xs text-onyx/65">{subtitle}</p>
              </div>

              {/* 1-TAP CONTACT & ARCHIVE ACTIONS */}
              <div className="flex flex-wrap items-center gap-2">
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-oxblood px-3.5 py-2 micro-label text-[9px] text-[#E8DED2] transition hover:bg-mahogany"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                )}
                {telHref && (
                  <a
                    href={telHref}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-bone px-3 py-2 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </a>
                )}
                {mailHref && (
                  <a
                    href={mailHref}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-bone px-3 py-2 micro-label text-[9px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </a>
                )}
                <button
                  type="button"
                  disabled={archiving}
                  onClick={handleToggleArchive}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-bone px-3 py-2 micro-label text-[9px] text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood disabled:opacity-50"
                >
                  {isArchived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                  {isArchived ? 'Restore Deal' : 'Archive / Lost'}
                </button>
              </div>
            </div>

            {/* UNIFIED WORKSPACE SUB-TABS */}
            <div className="mt-6 flex flex-wrap gap-2 pt-4 hairline-t">
              <Link
                href={`/dashboard/clients/${transactionId}`}
                className={`rounded-full px-4 py-2 micro-label text-[9px] transition ${
                  activeView === 'client'
                    ? 'bg-mahogany text-[#E8DED2]'
                    : 'bg-bone text-onyx/75 hairline-border hover:text-oxblood'
                }`}
              >
                Client Dossier &amp; Notes
              </Link>
              <Link
                href={`/dashboard/transactions/${transactionId}`}
                className={`rounded-full px-4 py-2 micro-label text-[9px] transition ${
                  activeView === 'transaction'
                    ? 'bg-mahogany text-[#E8DED2]'
                    : 'bg-bone text-onyx/75 hairline-border hover:text-oxblood'
                }`}
              >
                Stage, Financials &amp; Document Checklist
              </Link>
            </div>
          </section>

          {children}
        </main>
      </div>
    </div>
  );
}
