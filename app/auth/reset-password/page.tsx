'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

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
    <div className="flex min-h-screen items-center justify-center bg-ivory">
      <form onSubmit={handleSubmit} className="flex w-80 flex-col gap-4 rounded-md border border-stone p-8">
        <div className="text-center font-serif text-2xl tracking-widest text-navy">HOUSUS</div>
        {done ? (
          <p className="text-sm text-navy">Password updated. Redirecting to sign in…</p>
        ) : (
          <>
            <p className="text-sm text-navy/70">Choose a new password.</p>
            <Input type="password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Input type="password" placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            {error && (
              <div className="flex items-start justify-between gap-3 rounded-md border border-brick bg-brick/10 px-3.5 py-2.5 text-sm text-brick shadow-sm">
                <span>{error}</span>
                <button type="button" onClick={() => setError(null)} aria-label="Dismiss" className="leading-none text-brick/70 hover:text-brick">×</button>
              </div>
            )}
            <Button type="submit" className={saving ? 'opacity-60' : ''}>{saving ? 'Saving…' : 'Update password'}</Button>
          </>
        )}
      </form>
    </div>
  );
}
