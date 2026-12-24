'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { acceptInviteAccount } from '@/lib/actions/invites';

type Invite = { id: string; email: string; role: string; team_lead_id: string | null; status: string };

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={null}>
      <AcceptInviteForm />
    </Suspense>
  );
}

function AcceptInviteForm() {
  const token = useSearchParams().get('token');
  const router = useRouter();
  const [invite, setInvite] = useState<Invite | null | undefined>(undefined);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    if (!token) { setInvite(null); return; }
    supabase.rpc('invite_by_token', { p_token: token }).maybeSingle()
      .then(({ data, error }) => setInvite(error ? null : (data as Invite | null)));
  }, [token]);

  if (invite === undefined) {
    return (
      <div className="paper-texture flex min-h-screen items-center justify-center bg-bone px-4">
        <p className="text-sm text-onyx/70">Loading invite…</p>
      </div>
    );
  }
  if (!token || invite === null) {
    return (
      <div className="paper-texture flex min-h-screen items-center justify-center bg-bone px-4">
        <div className="w-full max-w-md rounded-2xl bg-alabaster p-8 text-center shadow-editorial hairline-border">
          <div className="font-serif text-xl tracking-[0.22em] text-mahogany">HOUSUS</div>
          <p className="mt-4 text-sm text-onyx/75">This invite link is invalid or has expired.</p>
        </div>
      </div>
    );
  }
  if (invite.status !== 'pending') {
    return (
      <div className="paper-texture flex min-h-screen items-center justify-center bg-bone px-4">
        <div className="w-full max-w-md rounded-2xl bg-alabaster p-8 text-center shadow-editorial hairline-border">
          <div className="font-serif text-xl tracking-[0.22em] text-mahogany">HOUSUS</div>
          <p className="mt-4 text-sm text-onyx/75">This invite has already been used.</p>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError('Missing invite token.');
      return;
    }
    const res = await acceptInviteAccount(token, password);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: res.email,
      password,
    });
    if (signInError) {
      setError(signInError.message);
      return;
    }
    router.push(res.role === 'admin' ? '/admin' : '/dashboard/onboarding');
  }

  return (
    <div className="paper-texture flex min-h-screen items-center justify-center bg-bone px-4">
      <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-alabaster p-8 shadow-editorial hairline-border">
        <div className="text-center font-serif text-xl tracking-[0.22em] text-mahogany">HOUSUS</div>
        <p className="text-center micro-label text-oxblood">Advisor Onboarding</p>
        <p className="text-center text-xs text-onyx/70">Activating account for <strong>{invite.email}</strong></p>
        <input
          type="password"
          placeholder="Choose a password (min 8 chars)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          className="h-11 w-full rounded-lg bg-surface px-3.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
        />
        {error && <p className="text-xs text-oxblood">{error}</p>}
        <button
          type="submit"
          className="h-11 w-full cursor-pointer rounded-lg bg-oxblood micro-label text-[10px] text-[#E8DED2] transition hover:bg-mahogany"
        >
          Activate Account
        </button>
      </form>
    </div>
  );
}
