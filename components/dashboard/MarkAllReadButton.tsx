'use client';
import { useRouter } from 'next/navigation';
import { markAllNotificationsRead } from '@/lib/actions/notifications';

export function MarkAllReadButton() {
  const router = useRouter();
  async function handleClick() {
    await markAllNotificationsRead();
    router.refresh();
  }
  return <button onClick={handleClick} className="text-sm text-navy/60 underline hover:no-underline">Mark all as read</button>;
}
