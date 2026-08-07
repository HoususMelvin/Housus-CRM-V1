'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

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
  const [invite, setInvite] = useState<{ id: string; email: string; role: string; team_lead_id: string | null; status: string } | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    if (!token) return;
    supabase.from('invites').select('id, email, role, team_lead_id, status').eq('token', token).maybeSingle()
      .then(({ data }) => setInvite(data));
  }, [token]);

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
    const { error: profileError } = await supabase.from('profiles').insert({ id: data.user.id, role: invite!.role, name: invite!.email, email: invite!.email, status: invite!.team_lead_id || invite!.role !== 'agent' ? 'active' : 'unassigned' });
    if (profileError) { setError(profileError.message); return; }
    const { error: agentDetailsError } = await supabase.from('agent_details').insert({ profile_id: data.user.id, team_lead_id: invite!.team_lead_id });
    if (agentDetailsError) { setError(agentDetailsError.message); return; }
    const { error: inviteError } = await supabase.from('invites').update({ status: 'accepted' }).eq('id', invite!.id);
    if (inviteError) { setError(inviteError.message); return; }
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
