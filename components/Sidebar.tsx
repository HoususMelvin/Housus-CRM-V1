'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RoleBadge } from '@/components/ui/RoleBadge';
import type { Profile } from '@/lib/types';

function SignOutButton() {
  const router = useRouter();
  async function handleSignOut() {
    await createClient().auth.signOut();
    router.push('/auth/login');
  }
  return <button onClick={handleSignOut} className="text-xs opacity-60 text-left">Sign out</button>;
}

export function Sidebar({ navItems, profile }: { navItems: { label: string; href: string }[]; profile: Profile }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between bg-navy px-4 py-3 text-ivory md:hidden">
        <span className="font-serif text-lg tracking-widest">HOUSUS</span>
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="p-1 text-2xl leading-none">☰</button>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-56 flex-shrink-0 -translate-x-full flex-col justify-between bg-navy p-6 text-ivory transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${open ? 'translate-x-0' : ''}`}
      >
        <div>
          <div className="mb-10 hidden font-serif text-lg tracking-widest md:block">HOUSUS</div>
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="rounded px-3 py-2 text-sm hover:bg-white/10">{item.label}</Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-2">
          <div className="text-sm">{profile.name}</div>
          <RoleBadge role={profile.role} />
          <SignOutButton />
        </div>
      </aside>
    </>
  );
}
