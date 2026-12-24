import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Role } from '@/lib/types';

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
export const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

export const canRunLiveCrmTests = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_SERVICE_KEY);

export function createAdminClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function createAnonClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function signInWithPassword(email: string, password: string): Promise<{
  client: SupabaseClient;
  userId: string;
  error: string | null;
}> {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { client, userId: '', error: error?.message ?? 'Sign-in failed' };
  }
  return { client, userId: data.user.id, error: null };
}

export type TestUser = {
  id: string;
  email: string;
  password: string;
  name: string;
  role: Role;
  client: SupabaseClient;
};

export class CrmTestHarness {
  readonly admin: SupabaseClient;
  readonly anon: SupabaseClient;
  readonly runId: string;
  readonly runStartIso: string;

  readonly userIds: string[] = [];
  readonly inviteIds: string[] = [];
  readonly inviteEmails: string[] = [];
  readonly propertyIds: string[] = [];
  readonly requestIds: string[] = [];
  readonly transactionIds: string[] = [];
  readonly clientIds: string[] = [];
  readonly careerAppIds: string[] = [];
  readonly appointmentIds: string[] = [];
  readonly storagePaths: string[] = [];
  readonly settingsToRestore = new Map<string, unknown>();
  readonly settingsToDelete: string[] = [];

  constructor(suiteTag: string) {
    this.admin = createAdminClient();
    this.anon = createAnonClient();
    this.runId = `${suiteTag}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`.toLowerCase();
    this.runStartIso = new Date().toISOString();
  }

  uniqueEmail(label: string): string {
    return `qa.${this.runId}.${label}@test.housus.local`;
  }

  uniquePhone(seq: number): string {
    const tail = String(Date.now()).slice(-6);
    return `+6019${seq}${tail}`;
  }

  async createUser(opts: {
    label: string;
    role: Role;
    status?: 'active' | 'unassigned' | 'suspended';
    name?: string;
    phone?: string | null;
    coverageAreas?: string[];
    specialties?: string[];
    teamLeadId?: string | null;
    renNumber?: string | null;
    photoUrl?: string | null;
    createAgentDetails?: boolean;
  }): Promise<TestUser> {
    const email = this.uniqueEmail(opts.label);
    const password = `QaPass!${this.runId.slice(-6)}99`;
    const name = opts.name ?? `QA ${opts.label} ${this.runId.slice(-4)}`;

    const { data: created, error: createErr } = await this.admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });
    if (createErr || !created.user) {
      throw new Error(`Failed to create auth user ${email}: ${createErr?.message}`);
    }
    const id = created.user.id;
    this.userIds.push(id);

    const { error: profErr } = await this.admin.from('profiles').upsert(
      {
        id,
        role: opts.role,
        name,
        email,
        phone: opts.phone === undefined ? this.uniquePhone(this.userIds.length) : opts.phone,
        status: opts.status ?? 'active',
      },
      { onConflict: 'id' },
    );
    if (profErr) {
      throw new Error(`Failed to insert profile ${email}: ${profErr.message}`);
    }

    const shouldCreateDetails = opts.createAgentDetails ?? (opts.role === 'agent' || opts.role === 'team_lead');
    if (shouldCreateDetails) {
      const { error: detErr } = await this.admin.from('agent_details').upsert(
        {
          profile_id: id,
          team_lead_id: opts.teamLeadId ?? null,
          coverage_areas: opts.coverageAreas ?? [],
          specialties: opts.specialties ?? [],
          ren_number: opts.renNumber ?? null,
          photo_url: opts.photoUrl ?? null,
        },
        { onConflict: 'profile_id' },
      );
      if (detErr) {
        throw new Error(`Failed to insert agent_details ${email}: ${detErr.message}`);
      }
    }

    const signed = await signInWithPassword(email, password);
    if (signed.error) {
      throw new Error(`Failed to sign in test user ${email}: ${signed.error}`);
    }

    return {
      id,
      email,
      password,
      name,
      role: opts.role,
      client: signed.client,
    };
  }

  async trackUserByEmail(email: string): Promise<string | null> {
    const { data } = await this.admin
      .from('profiles')
      .select('id')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle();
    if (data?.id && !this.userIds.includes(data.id)) {
      this.userIds.push(data.id);
    }
    return (data?.id as string | undefined) ?? null;
  }

  async snapshotSetting(key: string): Promise<void> {
    if (this.settingsToRestore.has(key)) return;
    const { data } = await this.admin.from('settings').select('value').eq('key', key).maybeSingle();
    if (data) {
      this.settingsToRestore.set(key, data.value);
    } else {
      this.settingsToDelete.push(key);
    }
  }

  async cleanup(): Promise<void> {
    // 1. Restore settings first so live DB is never left altered
    for (const [key, value] of Array.from(this.settingsToRestore.entries())) {
      await this.admin.from('settings').upsert({ key, value }, { onConflict: 'key' });
    }
    if (this.settingsToDelete.length > 0) {
      await this.admin.from('settings').delete().in('key', this.settingsToDelete);
    }

    // 2. Discover any auth users created for tracked invite emails
    for (const email of this.inviteEmails) {
      await this.trackUserByEmail(email);
    }
    if (this.inviteEmails.length > 0) {
      const { data: listed } = await this.admin.auth.admin.listUsers({ perPage: 200 });
      for (const u of listed?.users ?? []) {
        if (u.email && this.inviteEmails.includes(u.email.toLowerCase()) && !this.userIds.includes(u.id)) {
          this.userIds.push(u.id);
        }
      }
    }

    // 3. Find all transactions owned by test users or linked to test requests
    const txIds = new Set<string>(this.transactionIds);
    if (this.userIds.length > 0) {
      const { data: userTxs } = await this.admin.from('transactions').select('id').in('agent_id', this.userIds);
      for (const t of userTxs ?? []) txIds.add(t.id as string);
    }
    if (this.requestIds.length > 0) {
      const { data: reqTxs } = await this.admin.from('transactions').select('id').in('request_id', this.requestIds);
      for (const t of reqTxs ?? []) txIds.add(t.id as string);
    }
    const allTxIds = Array.from(txIds);

    // 4. Find all requests assigned to test users or linked to test properties/clients
    const reqIds = new Set<string>(this.requestIds);
    if (this.userIds.length > 0) {
      const { data: userReqs } = await this.admin.from('requests').select('id').in('assigned_agent_id', this.userIds);
      for (const r of userReqs ?? []) reqIds.add(r.id as string);
    }
    if (this.propertyIds.length > 0) {
      const { data: propReqs } = await this.admin.from('requests').select('id').in('property_id', this.propertyIds);
      for (const r of propReqs ?? []) reqIds.add(r.id as string);
    }
    if (this.clientIds.length > 0) {
      const { data: cliReqs } = await this.admin.from('requests').select('id').in('client_id', this.clientIds);
      for (const r of cliReqs ?? []) reqIds.add(r.id as string);
    }
    const allReqIds = Array.from(reqIds);

    // 5. Delete child records in FK-safe order
    if (allTxIds.length > 0) {
      await this.admin.from('activity_log').delete().eq('entity_type', 'transaction').in('entity_id', allTxIds);
      await this.admin.from('appointments').delete().in('transaction_id', allTxIds);
      await this.admin.from('notes').delete().in('transaction_id', allTxIds);
      await this.admin.from('documents').delete().in('transaction_id', allTxIds);
      await this.admin.from('reviews').delete().in('transaction_id', allTxIds);
      await this.admin.from('transactions').delete().in('id', allTxIds);
    }

    if (this.appointmentIds.length > 0) {
      await this.admin.from('appointments').delete().in('id', this.appointmentIds);
    }
    if (this.userIds.length > 0) {
      await this.admin.from('appointments').delete().in('agent_id', this.userIds);
      await this.admin.from('notes').delete().in('author_id', this.userIds);
      await this.admin.from('notifications').delete().in('recipient_id', this.userIds);
      await this.admin.from('applications').delete().in('agent_id', this.userIds);
      await this.admin.from('request_agent_history').delete().in('agent_id', this.userIds);
      await this.admin.from('agent_reviews').delete().in('agent_id', this.userIds);
    }

    // Clean up admin notifications created by our test leads
    await this.admin
      .from('notifications')
      .delete()
      .gte('created_at', this.runStartIso)
      .ilike('body', `%${this.runId}%`);

    if (allReqIds.length > 0) {
      await this.admin.from('applications').delete().in('request_id', allReqIds);
      await this.admin.from('request_agent_history').delete().in('request_id', allReqIds);
      await this.admin.from('requests').delete().in('id', allReqIds);
    }

    if (this.propertyIds.length > 0) {
      await this.admin.from('properties').delete().in('id', this.propertyIds);
    }
    if (this.userIds.length > 0) {
      await this.admin.from('properties').delete().in('listed_by_agent_id', this.userIds);
      await this.admin
        .from('properties')
        .update({ exclusive_agent_id: null, is_exclusive: false })
        .in('exclusive_agent_id', this.userIds);
    }

    if (this.clientIds.length > 0) {
      await this.admin.from('clients').delete().in('id', this.clientIds);
    }

    if (this.careerAppIds.length > 0) {
      await this.admin.from('career_applications').delete().in('id', this.careerAppIds);
    }

    if (this.inviteIds.length > 0) {
      await this.admin.from('invites').delete().in('id', this.inviteIds);
    }
    if (this.inviteEmails.length > 0) {
      await this.admin.from('invites').delete().in('email', this.inviteEmails);
    }
    if (this.userIds.length > 0) {
      await this.admin.from('invites').delete().in('invited_by', this.userIds);
      await this.admin.from('invites').delete().in('team_lead_id', this.userIds);
      await this.admin.from('agent_details').update({ team_lead_id: null }).in('team_lead_id', this.userIds);
    }

    // 6. Clean up uploaded storage objects in parallel
    if (this.storagePaths.length > 0) {
      await this.admin.storage.from('agent-photos').remove(this.storagePaths);
    }
    await Promise.all(
      this.userIds.map(async (uid) => {
        const { data: files } = await this.admin.storage.from('agent-photos').list(uid);
        if (files && files.length > 0) {
          await this.admin.storage
            .from('agent-photos')
            .remove(files.map((f) => `${uid}/${f.name}`));
        }
      }),
    );

    // 7. Delete test auth users in parallel (cascades to profiles & agent_details).
    // Clear notifications one last time in case a parallel suite triggered an admin alert.
    if (this.userIds.length > 0) {
      await this.admin.from('notifications').delete().in('recipient_id', this.userIds);
      await Promise.all(this.userIds.map((uid) => this.admin.auth.admin.deleteUser(uid)));
    }
  }
}
