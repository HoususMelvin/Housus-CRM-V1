'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Briefcase,
  Building2,
  ExternalLink,
  Home,
  Inbox,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  X,
} from 'lucide-react';
import logoBlownUp from '@/assets/logo-blown-up-transparent.png';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/types';

const ADMIN_NAV = [
  { label: 'Executive Desk', href: '/admin', icon: Home, exact: true },
  { label: 'Agents & Invites', href: '/admin/agents', icon: Users, exact: false },
  { label: 'Leads & Careers', href: '/admin/leads', icon: Inbox, exact: false },
  { label: 'Exclusive Listings', href: '/admin/listings', icon: Building2, exact: false },
  { label: 'System Settings', href: '/admin/settings', icon: Settings, exact: false },
];

export function AdminShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  }

  const initials = profile.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="paper-texture flex min-h-screen flex-col bg-bone text-onyx lg:flex-row">
      {/* Single sticky bar on mobile (fixes mobile logo misroute & prevents double-sticky overlap) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-taupe/20 bg-mahogany px-5 py-3 text-[#E8DED2] lg:hidden">
        <Link href="/admin" className="flex items-center gap-3">
          <Image src={logoBlownUp} alt="Housus" width={40} height={40} className="h-10 w-10 object-contain" />
          <span className="micro-label text-[10px] text-taupe">Admin Console</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open Navigation"
          className="rounded-md border border-taupe/30 p-2 text-[#E8DED2]"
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
            <Link href="/admin">
              <Image
                src={logoBlownUp}
                alt="Housus Real Estate"
                width={140}
                height={140}
                priority
                className="h-28 w-auto object-contain"
              />
            </Link>
            <span className="mt-2 micro-label text-[9px] text-taupe">Admin Console</span>
          </div>

          <nav className="space-y-1.5 px-4 pt-6" aria-label="Admin Navigation">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`relative flex items-center justify-between rounded-lg px-4 py-3 transition-colors duration-300 ${
                    isActive ? 'text-[#E8DED2]' : 'text-taupe hover:bg-white/5 hover:text-[#E8DED2]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="admin-active-nav-pill"
                      transition={{ duration: reduce ? 0 : 0.4, ease: [0.4, 0, 0.2, 1] }}
                      className="absolute inset-0 rounded-lg bg-oxblood"
                      aria-hidden
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-3.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="micro-label text-[11px] tracking-[0.14em]">{item.label}</span>
                  </div>
                  {isActive && <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-[#E8DED2]" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-taupe/15 bg-onyx/25 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-taupe/40 bg-oxblood font-serif text-base text-[#E8DED2]">
              {initials || 'AD'}
            </div>
            <div className="min-w-0">
              <p className="truncate font-serif text-sm text-[#E8DED2]">{profile.name}</p>
              <p className="truncate text-[11px] text-taupe">{profile.email}</p>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="mt-3 flex items-center justify-between rounded-lg border border-taupe/25 bg-oxblood/50 px-3 py-2 micro-label text-[8px] text-[#E8DED2] transition hover:bg-oxblood"
          >
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="h-3 w-3" />
              Switch to Agent Desk
            </span>
            <span>→</span>
          </Link>

          <div className="mt-3 flex items-center justify-between border-t border-taupe/15 pt-2.5">
            <span className="micro-label text-[8px] text-taupe/70">Admin</span>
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

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky only on desktop lg+ so mobile never has double-sticky bar overlap */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-bone/95 px-5 py-4 backdrop-blur-md hairline-b sm:px-8 lg:sticky lg:top-0 lg:z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="hidden cursor-pointer rounded-lg bg-alabaster/85 p-2 text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood lg:inline-flex"
            >
              {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </button>
            <span className="micro-label text-oxblood">Housus Operations</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="micro-label text-[9px] text-onyx/70 hover:text-oxblood hover:underline">
              My Agent Desk →
            </Link>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 micro-label text-[9px] text-onyx/65 hover:text-oxblood"
            >
              Public Site
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-7 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
