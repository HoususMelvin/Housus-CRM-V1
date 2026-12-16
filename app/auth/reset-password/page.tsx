'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }

    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) { setError(error.message); return; }
    setDone(true);
    setTimeout(() => router.push('/auth/login'), 2000);
  }

  return (
    <div className="paper-texture flex min-h-screen items-center justify-center bg-bone px-4">
      <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-alabaster p-8 shadow-editorial hairline-border">
        <div className="text-center font-serif text-xl tracking-[0.22em] text-mahogany">HOUSUS</div>
        <p className="text-center micro-label text-oxblood">Reset Password</p>
        {done ? (
          <p className="text-center text-sm text-onyx/80">Password updated. Redirecting to sign in…</p>
        ) : (
          <>
            <p className="text-center text-xs text-onyx/70">Choose a new password for your Housus account.</p>
            <input
              type="password"
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-11 w-full rounded-lg bg-surface px-3.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="h-11 w-full rounded-lg bg-surface px-3.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
            />
            {error && (
              <div className="flex items-start justify-between gap-3 rounded-lg border border-oxblood/40 bg-oxblood/10 px-3.5 py-2.5 text-xs text-oxblood">
                <span>{error}</span>
                <button type="button" onClick={() => setError(null)} aria-label="Dismiss" className="leading-none">×</button>
              </div>
            )}
            <button
              type="submit"
              disabled={saving}
              className="h-11 w-full cursor-pointer rounded-lg bg-oxblood micro-label text-[10px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Update Password'}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
