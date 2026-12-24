'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-md border border-brick bg-brick/10 px-3.5 py-2.5 text-sm text-brick shadow-sm"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="leading-none text-brick/70 hover:text-brick"
      >
        ×
      </button>
    </div>
  );
}

const primaryButtonClass =
  'inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-accent px-5 font-display text-[13px] font-medium tracking-wide text-white transition-colors duration-200 hover:bg-accent-dark disabled:opacity-50';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<'signin' | 'forgot-password'>('signin');
  const [resetSent, setResetSent] = useState(false);
  const [resetting, setResetting] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setSubmitting(false);
      setError('Incorrect email or password. Please try again.');
      return;
    }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
    if (profile?.role === 'admin') {
      router.push('/admin');
      return;
    }
    const agentDashboardUrl = process.env.NEXT_PUBLIC_AGENT_DASHBOARD_URL || '/dashboard';
    if (/^https?:\/\//.test(agentDashboardUrl)) {
      try {
        const parsed = new URL(agentDashboardUrl);
        if (typeof window !== 'undefined' && parsed.origin !== window.location.origin && parsed.pathname.startsWith('/dashboard')) {
          router.push(`${parsed.pathname}${parsed.search}${parsed.hash}`);
        } else {
          window.location.assign(agentDashboardUrl);
        }
      } catch {
        router.push('/dashboard');
      }
    } else {
      router.push(agentDashboardUrl);
    }
  }

  async function handleForgotPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setResetting(true);
    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    setResetting(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setResetSent(true);
  }

  if (mode === 'forgot-password') {
    return (
      <form onSubmit={handleForgotPassword} className="flex flex-col gap-5">
        {resetSent ? (
          <p className="rounded-md border border-line bg-paper/60 px-3.5 py-3 text-sm leading-relaxed text-ink">
            If an account exists for that email, a password reset link has been sent.
          </p>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-muted">
              Enter your work email and we&apos;ll send you a link to reset your password.
            </p>
            <div>
              <label htmlFor="reset-email" className="field-label">
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@housus.co"
                  className="field pl-10"
                />
              </div>
            </div>
            {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
            <button type="submit" disabled={resetting} className={primaryButtonClass}>
              {resetting ? 'Sending…' : 'Send reset link'}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setMode('signin');
            setError(null);
            setResetSent(false);
          }}
          className="self-start text-xs font-medium text-muted underline underline-offset-4 transition-colors hover:text-ink"
        >
          ← Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <label htmlFor="agent-email" className="field-label">
          Work email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="agent-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@housus.co"
            className="field pl-10"
          />
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label htmlFor="agent-password" className="field-label mb-0">
            Password
          </label>
          <button
            type="button"
            onClick={() => {
              setMode('forgot-password');
              setError(null);
            }}
            className="text-xs font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            Forgot password?
          </button>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="agent-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="field pl-10 pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted transition-colors hover:text-ink"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <button type="submit" disabled={submitting} className={`mt-1 ${primaryButtonClass}`}>
        {submitting ? 'Signing in…' : 'Sign in'}
      </button>

      <p className="border-t border-line pt-4 text-xs leading-relaxed text-muted">
        Agent accounts are invite-only. Need access? Ask your team lead or admin to send an invite link.
      </p>
    </form>
  );
}
