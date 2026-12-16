'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { createClient } from '@/lib/supabase/client';
import { updateProfileDetails } from '@/lib/actions/profile';

export function AccountSettings({ name: initialName, phone: initialPhone, email, renNumber: initialRen }: { name: string; phone: string | null; email: string; renNumber?: string | null }) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone ?? '');
  const [renNumber, setRenNumber] = useState(initialRen ?? '');
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsMessage, setDetailsMessage] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');

  const router = useRouter();

  async function saveDetails() {
    setSavingDetails(true);
    setDetailsMessage('');
    const result = await updateProfileDetails(name, phone, renNumber);
    setSavingDetails(false);
    setDetailsMessage(result.ok ? 'Saved.' : result.error);
    if (result.ok) router.refresh();
  }

  async function savePassword() {
    if (password.length < 8) {
      setPasswordMessage('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setPasswordMessage('Passwords do not match.');
      return;
    }
    setSavingPassword(true);
    setPasswordMessage('');
    const { error } = await createClient().auth.updateUser({ password });
    setSavingPassword(false);
    if (error) {
      setPasswordMessage(error.message);
    } else {
      setPassword('');
      setConfirmPassword('');
      setPasswordMessage('Password updated.');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:max-w-[360px]">
        <label className="flex flex-col gap-1 text-xs font-medium uppercase tracking-wide text-navy/50">
          Name
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium uppercase tracking-wide text-navy/50">
          Phone
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+60…" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium uppercase tracking-wide text-navy/50">
          REN number
          <Input value={renNumber} onChange={(e) => setRenNumber(e.target.value)} placeholder="REN 12345" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium uppercase tracking-wide text-navy/50">
          Email
          <Input value={email} disabled className="cursor-not-allowed opacity-60" />
        </label>
        <p className="text-xs text-stone">Email is set when your account is created and can&apos;t be changed here.</p>
        <div className="flex items-center gap-3">
          <Button onClick={saveDetails} className={savingDetails ? 'opacity-60' : ''}>{savingDetails ? 'Saving…' : 'Save'}</Button>
          {detailsMessage && <span className="text-xs text-navy/60">{detailsMessage}</span>}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-sand pt-6 sm:max-w-[360px]">
        <p className="text-xs font-medium uppercase tracking-wide text-navy/50">Change password</p>
        <Input type="password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Input type="password" placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        <div className="flex items-center gap-3">
          <Button onClick={savePassword} className={savingPassword ? 'opacity-60' : ''}>{savingPassword ? 'Updating…' : 'Update password'}</Button>
          {passwordMessage && <span className="text-xs text-navy/60">{passwordMessage}</span>}
        </div>
      </div>
    </div>
  );
}
