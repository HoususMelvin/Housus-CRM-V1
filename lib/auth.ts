import { createServerClient } from './supabase/server';
import type { Profile, Role } from './types';

export function isRoleAllowed(role: Role, allowed: Role[]): boolean {
  return allowed.includes(role);
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  return data as Profile | null;
}

export async function requireRole(allowed: Role[]): Promise<Profile> {
  const profile = await getCurrentProfile();
  const { redirect } = await import('next/navigation');
  if (!profile || profile.status === 'suspended') {
    redirect('/auth/login');
  }
  if (!isRoleAllowed(profile!.role, allowed)) {
    redirect(profile!.role === 'admin' ? '/admin' : '/dashboard');
  }
  return profile as Profile;
}
