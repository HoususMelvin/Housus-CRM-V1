import { getCurrentProfile } from '@/lib/auth';
import { parseAppointmentTitle } from '@/lib/appointment-meta';
import {
  classifyFollowUpUrgency,
  computeFollowUpQueue,
  getDaysSinceContact,
  type FollowUpSourceTransaction,
} from '@/lib/follow-ups';
import { getLeadTemperature } from '@/lib/lead-temperature';
import { syncQuietLeadNotifications } from '@/lib/actions/notifications';
import { createServerClient } from '@/lib/supabase/server';
import { properties as staticProperties } from '@/data/properties';
import { getPropertyDetails } from '@/data/propertyDetails';
import {
  PIPELINE_STAGES,
  type AgendaItem,
  type AgentProfileSummary,
  type Appointment,
  type AppointmentType,
  type CalculatorProperty,
  type CalculatorUnitOption,
  type DashboardInitialData,
  type DashboardTab,
  type DealRecord,
  type EnclaveActivityRow,
  type FollowUpTask,
  type IncomingRequest,
  type ListingSpotlight,
  type NotificationItem,
  type PipelineStage,
} from '@/data/dashboard';

const STAGE_PROBABILITY: Record<PipelineStage, number> = {
  'New Lead': 15,
  Contacted: 30,
  'In Discussion': 50,
  Viewing: 70,
  Proposal: 90,
  Closed: 100,
};

const VALID_APPT_TYPES = new Set<AppointmentType>(['viewing', 'call', 'meeting', 'task']);

function toInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatRoleLabel(role: string): string {
  if (role === 'team_lead') return 'Team Lead';
  if (role === 'admin') return 'Admin';
  return 'Agent';
}

function formatTimeShort(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString('en-MY', { day: '2-digit', month: 'short' });
}

function normalizeStage(stage: string): PipelineStage {
  return (PIPELINE_STAGES as readonly string[]).includes(stage)
    ? (stage as PipelineStage)
    : 'New Lead';
}

export async function loadDashboardData(): Promise<DashboardInitialData> {
  const profile = await getCurrentProfile();
  if (!profile) {
    throw new Error('Unauthorized');
  }

  const supabase = await createServerClient();

  const [
    { data: agentDetails },
    { data: txRows },
    { data: reqRows },
    { data: apptRows },
    { data: notifRows },
    { data: propRows },
  ] = await Promise.all([
    supabase
      .from('agent_details')
      .select('coverage_areas, specialties, ren_number, photo_url, blurb, quote')
      .eq('profile_id', profile.id)
      .maybeSingle(),
    supabase
      .from('transactions')
      .select(
        'id, request_id, type, current_stage, deal_value, commission_rate, last_contacted_at, is_dead, client_name, client_phone, client_email, client_interest, lead_quality, created_at, requests(client_name, client_phone, client_email, preferred_location, budget_range, message, properties(title, area, price, size, bedrooms, tenure)), notes(body, created_at), documents(id, name, status)',
      )
      .eq('agent_id', profile.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('requests')
      .select(
        'id, transaction_type, preferred_location, budget_range, message, status, sla_deadline, created_at, client_name, client_phone, client_email, properties(title, area)',
      )
      .eq('assigned_agent_id', profile.id)
      .in('status', ['assigned', 'selected'])
      .order('created_at', { ascending: false }),
    supabase
      .from('appointments')
      .select('id, title, type, scheduled_at')
      .eq('agent_id', profile.id)
      .order('scheduled_at', { ascending: true }),
    supabase
      .from('notifications')
      .select('id, body, is_read, created_at')
      .eq('recipient_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('properties')
      .select('id, slug, title, area, price, size, bedrooms, tenure, highlight, is_featured')
      .eq('status', 'available')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  const focusAreas = (agentDetails?.coverage_areas as string[] | null) ?? [];
  const specialties = (agentDetails?.specialties as string[] | null) ?? [];
  const renNumber = (agentDetails?.ren_number as string | null) ?? null;
  const photoUrl = (agentDetails?.photo_url as string | null) ?? null;
  const blurb = (agentDetails?.blurb as string | null) ?? null;
  const quote = (agentDetails?.quote as string | null) ?? null;
  const needsOnboarding =
    profile.role !== 'admin' &&
    (!profile.name.trim() ||
      profile.name.trim().toLowerCase() === profile.email.trim().toLowerCase() ||
      !profile.phone?.trim());
  const licenseParts = [
    renNumber || 'Pending REN',
    focusAreas.length > 0 ? focusAreas.slice(0, 2).join(' & ') : 'Kuala Lumpur',
  ];

  const agentProfile: AgentProfileSummary = {
    id: profile.id,
    name: profile.name,
    initials: toInitials(profile.name),
    role: formatRoleLabel(profile.role),
    rawRole: profile.role,
    title: profile.role === 'admin' ? 'Managing Principal' : 'Property Advisor',
    license: licenseParts.join(' • '),
    email: profile.email,
    phone: profile.phone ?? '—',
    focusAreas,
    renNumber,
    photoUrl,
    specialties,
    blurb,
    quote,
    needsOnboarding,
  };

  type TxJoinRequest = {
    client_name: string | null;
    client_phone: string | null;
    client_email: string | null;
    preferred_location: string | null;
    budget_range: string | null;
    message: string | null;
    properties: {
      title: string | null;
      area: string | null;
      price: number | null;
      size: number | null;
      bedrooms: number | null;
      tenure: string | null;
    } | null;
  } | null;

  type TxNote = { body: string; created_at: string };
  type TxDoc = { id: string; name: string; status: string };

  const now = new Date();
  const dealIdByRequestId = new Map<string, string>();

  const deals: DealRecord[] = (txRows ?? []).map((t) => {
    const id = t.id as string;
    const requestId = (t.request_id as string | null) ?? null;
    if (requestId) dealIdByRequestId.set(requestId, id);

    const req = t.requests as unknown as TxJoinRequest;
    const prop = req?.properties ?? null;
    const stage = normalizeStage(t.current_stage as string);
    const dealValue = Number(t.deal_value ?? prop?.price ?? 0);
    // commission_rate is stored in percentage points (e.g. 2 = 2%, 1 = 1%, 0.5 = 0.5%).
    const commRatePct = t.commission_rate != null ? Number(t.commission_rate) : 2;
    const fee =
      dealValue > 0 && Number.isFinite(commRatePct) && commRatePct >= 0
        ? Math.round(dealValue * (commRatePct / 100))
        : 0;

    const specsParts = [
      prop?.size ? `${Number(prop.size).toLocaleString('en-MY')} sq.ft` : null,
      prop?.bedrooms ? `${prop.bedrooms} Beds` : null,
      prop?.tenure ?? null,
    ].filter(Boolean);

    const rawNotes = ((t.notes as unknown as TxNote[] | null) ?? [])
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((n) => `${formatRelativeDate(n.created_at)}: ${n.body}`);

    const rawDocs = (t.documents as unknown as TxDoc[] | null) ?? [];
    const pendingDocs = rawDocs.filter((d) => d.status === 'pending');
    const verifiedDocs = rawDocs.filter((d) => d.status === 'verified');

    const clientPhone = ((t.client_phone as string | null) ?? req?.client_phone ?? null)?.trim() || null;
    const clientEmail = ((t.client_email as string | null) ?? req?.client_email ?? null)?.trim() || null;
    const buyerName = ((t.client_name as string | null) ?? req?.client_name ?? 'Unnamed Client').trim() || 'Unnamed Client';
    const isArchived = Boolean(t.is_dead);
    const lastContactedAt = (t.last_contacted_at as string | null) ?? (t.created_at as string);
    const daysSinceContact = getDaysSinceContact(lastContactedAt, now);
    const followUpUrgency = classifyFollowUpUrgency(daysSinceContact);
    const temperature = getLeadTemperature(lastContactedAt, isArchived, now);

    return {
      id,
      shortRef: `#${id.slice(0, 6).toUpperCase()}`,
      requestId,
      property:
        prop?.title ??
        (t.client_interest as string | null) ??
        req?.preferred_location ??
        `${String(t.type).toUpperCase()} Enquiry`,
      enclave: prop?.area ?? req?.preferred_location ?? 'Kuala Lumpur',
      price: dealValue,
      commissionRate: commRatePct,
      buyer: buyerName,
      buyerOrigin: [t.type ? String(t.type).replace('_', ' ').toUpperCase() : null, clientPhone].filter(Boolean).join(' • ') || 'CRM Client',
      clientPhone,
      clientEmail,
      transactionType: String(t.type ?? 'buy'),
      stage,
      fee,
      probability: STAGE_PROBABILITY[stage],
      specs: specsParts.join(' • ') || 'Specifications pending',
      legalStatus: isArchived ? 'Closed / Archived' : `Current stage: ${stage}`,
      financing: req?.budget_range ? `Budget: ${req.budget_range}` : 'Financing / budget pending',
      preferences: req?.message ?? (t.client_interest as string | null) ?? 'No additional notes recorded.',
      notes: rawNotes,
      isArchived,
      isManual: !requestId,
      lastContactedAt,
      daysSinceContact,
      followUpUrgency,
      temperature,
      leadQuality: (t.lead_quality as string | null) ?? null,
      pendingDocsCount: pendingDocs.length,
      verifiedDocsCount: verifiedDocs.length,
      totalDocsCount: rawDocs.length,
      pendingDocNames: pendingDocs.map((d) => d.name),
      pendingDocs: pendingDocs.map((d) => ({
        id: d.id,
        name: d.name,
        status: d.status,
      })),
    };
  });

  const dealById = new Map(deals.map((d) => [d.id, d]));

  function resolveDealId(token: string | null): string | null {
    if (!token) return null;
    const lower = token.toLowerCase();
    if (dealById.has(lower)) return lower;
    const prefixMatch = deals.find((d) => d.id.toLowerCase().startsWith(lower));
    return prefixMatch?.id ?? null;
  }

  const requests: IncomingRequest[] = (reqRows ?? []).map((r) => {
    const reqId = r.id as string;
    const prop = r.properties as unknown as { title: string | null; area: string | null } | null;
    return {
      id: reqId,
      clientName: (r.client_name as string | null) ?? 'Website Visitor',
      clientPhone: ((r.client_phone as string | null) ?? '').trim() || null,
      clientEmail: ((r.client_email as string | null) ?? '').trim() || null,
      message: ((r.message as string | null) ?? '').trim() || null,
      slaDeadline: (r.sla_deadline as string | null) ?? null,
      source: r.transaction_type ? String(r.transaction_type).replace('_', ' ').toUpperCase() : 'GENERAL',
      property: prop?.title ?? (r.preferred_location as string | null) ?? prop?.area ?? 'General Enquiry',
      budget: (r.budget_range as string | null) ?? 'Not specified',
      receivedAt: formatRelativeDate(r.created_at as string),
      status: r.status === 'selected' ? 'Accepted' : 'Assigned',
      acceptedDealId: dealIdByRequestId.get(reqId) ?? null,
    };
  });

  const appointments: Appointment[] = (apptRows ?? []).map((a) => {
    const rawType = String(a.type ?? 'viewing').toLowerCase() as AppointmentType;
    const parsed = parseAppointmentTitle(a.title as string);
    const resolvedDealId = resolveDealId(parsed.dealId);
    const linkedDeal = resolvedDealId ? dealById.get(resolvedDealId) : undefined;
    return {
      id: a.id as string,
      title: parsed.cleanTitle,
      type: VALID_APPT_TYPES.has(rawType) ? rawType : 'viewing',
      scheduledAt: a.scheduled_at as string,
      completed: parsed.completed,
      dealId: resolvedDealId,
      dealLabel: linkedDeal ? `${linkedDeal.buyer} (${linkedDeal.property})` : null,
    };
  });

  const todayStr = now.toDateString();
  const agenda: AgendaItem[] = appointments
    .filter((a) => new Date(a.scheduledAt).toDateString() === todayStr)
    .map((a) => ({
      id: a.id,
      time: formatTimeShort(a.scheduledAt),
      title: a.title,
      meta: a.dealLabel ? `${a.type.charAt(0).toUpperCase() + a.type.slice(1)} • ${a.dealLabel}` : a.type.charAt(0).toUpperCase() + a.type.slice(1),
      type: a.type,
      completed: Boolean(a.completed),
      dealId: a.dealId ?? null,
      dealLabel: a.dealLabel ?? null,
    }));

  const followUpSources: FollowUpSourceTransaction[] = deals.map((d) => ({
    id: d.id,
    clientName: d.buyer,
    propertyTitle: d.property,
    currentStage: d.stage,
    lastContactedAt: d.lastContactedAt,
    isDead: d.isArchived,
  }));

  const followUps: FollowUpTask[] = computeFollowUpQueue(followUpSources, now, 12);

  let effectiveNotifRows = notifRows ?? [];
  const createdAlerts = await syncQuietLeadNotifications(profile.id, followUpSources);
  if (createdAlerts > 0) {
    const { data: refreshedNotifs } = await supabase
      .from('notifications')
      .select('id, body, is_read, created_at')
      .eq('recipient_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(30);
    if (refreshedNotifs) effectiveNotifRows = refreshedNotifs;
  }

  const notifications: NotificationItem[] = effectiveNotifRows.map((n) => {
    const rawBody = String(n.body ?? '');
    const dealMatch = /\[deal:([a-f0-9-]+)\]/i.exec(rawBody);
    let dealId = resolveDealId(dealMatch?.[1] ?? null);

    // Fallback: match client name mentioned in older notifications against active deals
    if (!dealId) {
      const matchedByBuyer = deals.find(
        (d) => d.buyer.length >= 3 && rawBody.toLowerCase().includes(d.buyer.toLowerCase()),
      );
      if (matchedByBuyer) dealId = matchedByBuyer.id;
    }

    let targetTab: DashboardTab | null = null;
    if (!dealId && /new lead|incoming request|sla/i.test(rawBody)) {
      targetTab = 'requests';
    }

    const body = rawBody.replace(/\s*\[deal:[a-f0-9-]+\]/gi, '');
    const [titlePart, ...rest] = body.split('—');
    return {
      id: n.id as string,
      title: titlePart.trim() || 'Notification',
      detail: rest.join('—').trim() || body,
      time: formatRelativeDate(n.created_at as string),
      unread: !n.is_read,
      dealId,
      targetTab,
    };
  });

  const spotlights: ListingSpotlight[] = (propRows ?? []).slice(0, 3).map((p) => {
    const priceNum = Number(p.price ?? 0);
    const specsParts = [
      p.size ? `${Number(p.size).toLocaleString('en-MY')} sq.ft` : null,
      p.bedrooms ? `${p.bedrooms} Beds` : null,
      p.tenure ?? null,
    ].filter(Boolean);
    return {
      id: p.id as string,
      slug: p.slug as string,
      title: p.title as string,
      enclave: (p.area as string | null) ?? 'Kuala Lumpur',
      price: priceNum > 0 ? `RM ${priceNum.toLocaleString('en-MY')}` : 'Price on enquiry',
      specs: specsParts.join(' • ') || 'New Launch',
      subtitle: (p.highlight as string | null) ?? '',
    };
  });

  const staticBySlug = new Map(staticProperties.map((sp, idx) => [sp.slug, { prop: sp, idx }]));
  const calculatorProperties: CalculatorProperty[] = (propRows ?? []).map((p) => {
    const slug = p.slug as string;
    const match = staticBySlug.get(slug);
    const units: CalculatorUnitOption[] = match
      ? getPropertyDetails(match.prop, match.idx).floorPlans.map((fp) => ({
          type: fp.type,
          label: fp.layoutLabel ?? `${fp.type} (${fp.bedrooms} Bed, ${fp.builtUp.toLocaleString('en-MY')} sq.ft)`,
          bedrooms: fp.bedrooms,
          bathrooms: fp.bathrooms,
          builtUp: fp.builtUp,
          priceFrom: fp.priceFrom,
          priceTo: fp.priceTo,
        }))
      : [];

    return {
      id: p.id as string,
      slug,
      title: p.title as string,
      area: (p.area as string | null) ?? 'Kuala Lumpur',
      basePrice: Number(p.price ?? match?.prop.priceFrom ?? 1_000_000),
      baseSize: Number(p.size ?? match?.prop.sizeFrom ?? 1_000),
      tenure: (p.tenure as string | null) ?? match?.prop.tenure ?? 'Freehold',
      units,
    };
  });

  const enclaveMap = new Map<string, { active: number; volume: number }>();
  for (const d of deals) {
    if (d.stage === 'Closed' || d.isArchived) continue;
    const prev = enclaveMap.get(d.enclave) ?? { active: 0, volume: 0 };
    prev.active += 1;
    prev.volume += d.price;
    enclaveMap.set(d.enclave, prev);
  }
  const enclaveActivity: EnclaveActivityRow[] = Array.from(enclaveMap.entries())
    .map(([enclave, stats]) => ({ enclave, ...stats }))
    .sort((a, b) => b.volume - a.volume || b.active - a.active)
    .slice(0, 5);

  return {
    profile: agentProfile,
    deals,
    spotlights,
    calculatorProperties,
    agenda,
    followUps,
    requests,
    notifications,
    appointments,
    enclaveActivity,
  };
}
