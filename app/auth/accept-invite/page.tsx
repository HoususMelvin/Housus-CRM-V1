'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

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
  // undefined = still loading, null = not found/errored, object = found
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
    return <div className="flex min-h-screen items-center justify-center bg-ivory"><p className="text-navy">Loading…</p></div>;
  }
  if (!token || invite === null) {
    return <div className="flex min-h-screen items-center justify-center bg-ivory"><p className="text-navy">This invite link is invalid or has expired.</p></div>;
  }
  if (invite.status !== 'pending') {
    return <div className="flex min-h-screen items-center justify-center bg-ivory"><p className="text-navy">This invite has already been used.</p></div>;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { data, error: signUpError } = await supabase.auth.signUp({ email: invite!.email, password });
    if (signUpError || !data.user) { setError(signUpError?.message ?? 'Could not create account.'); return; }
    const { error: acceptError } = await supabase.rpc('accept_invite', {
      p_token: token,
      p_profile_id: data.user.id,
      p_name: invite!.email,
    });
    if (acceptError) { setError(acceptError.message); return; }
    router.push('/dashboard');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory">
      <form onSubmit={handleSubmit} className="flex w-80 flex-col gap-4 rounded-md border border-stone p-8">
        <div className="text-center font-serif text-2xl tracking-widest text-navy">HOUSUS</div>
        <Input type="password" placeholder="Choose a password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        {error && <p className="text-sm text-brick">{error}</p>}
        <Button type="submit">Activate account</Button>
      </form>
    </div>
  );
}
