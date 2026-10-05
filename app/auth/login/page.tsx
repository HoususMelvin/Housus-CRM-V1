'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-md border border-brick bg-brick/10 px-3.5 py-2.5 text-sm text-brick shadow-sm">
      <span>{message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="leading-none text-brick/70 hover:text-brick">×</button>
    </div>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'signin' | 'forgot-password'>('signin');
  const [showUsernameHint, setShowUsernameHint] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetting, setResetting] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setError('Incorrect email or password. Please try again.'); return; }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
    router.push(profile?.role === 'admin' ? '/admin' : '/dashboard');
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResetting(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    setResetting(false);
    if (error) { setError(error.message); return; }
    setResetSent(true);
  }

  if (mode === 'forgot-password') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <form onSubmit={handleForgotPassword} className="flex w-80 flex-col gap-4 rounded-md border border-stone p-8">
          <div className="text-center font-serif text-2xl tracking-widest text-navy">HOUSUS</div>
          {resetSent ? (
            <p className="text-sm text-navy">If an account exists for that email, a password reset link has been sent.</p>
          ) : (
            <>
              <p className="text-sm text-navy/70">Enter your email and we&apos;ll send you a link to reset your password.</p>
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
              <Button type="submit" className={resetting ? 'opacity-60' : ''}>{resetting ? 'Sending…' : 'Send reset link'}</Button>
            </>
          )}
          <button
            type="button"
            onClick={() => { setMode('signin'); setError(null); setResetSent(false); }}
            className="text-sm text-navy/60 underline hover:no-underline"
          >
            ← Back to sign in
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory">
      <form onSubmit={handleSubmit} className="flex w-80 flex-col gap-4 rounded-md border border-stone p-8">
        <div className="text-center font-serif text-2xl tracking-widest text-navy">HOUSUS</div>
        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit">Sign in</Button>

        <div className="flex items-center justify-between text-xs">
          <button type="button" onClick={() => setShowUsernameHint((v) => !v)} className="text-navy/60 underline hover:no-underline">
            Forgot username?
          </button>
          <button type="button" onClick={() => { setMode('forgot-password'); setError(null); }} className="text-navy/60 underline hover:no-underline">
            Forgot password?
          </button>
        </div>
        {showUsernameHint && (
          <p className="text-xs text-navy/60">
            Your username is the email address your team lead invited you with. Contact your team lead if you&apos;re not sure what it is.
          </p>
        )}
      </form>
    </div>
  );
}
