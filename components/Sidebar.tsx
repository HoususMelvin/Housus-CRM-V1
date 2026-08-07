'use client';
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
  return (
    <aside className="flex w-56 flex-col justify-between bg-navy p-6 text-ivory">
      <div>
        <div className="mb-10 font-serif text-lg tracking-widest">HOUSUS</div>
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="rounded px-3 py-2 text-sm hover:bg-white/10">{item.label}</Link>
          ))}
        </nav>
      </div>
      <div className="flex flex-col gap-2">
        <div className="text-sm">{profile.name}</div>
        <RoleBadge role={profile.role} />
        <SignOutButton />
      </div>
    </aside>
  );
}
