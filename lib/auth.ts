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
  if (!profile || !isRoleAllowed(profile.role, allowed)) {
    const { redirect } = await import('next/navigation');
    redirect('/auth/login');
  }
  return profile as Profile;
}
