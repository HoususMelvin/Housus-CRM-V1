export type CareerApplicationInsert = {
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  income: string | null;
  team_size: string | null;
  country: string;
  state: string;
  opt_in: boolean;
  status: string;
};

export type CareerApplicationRow = CareerApplicationInsert & {
  id: string;
  created_at: string;
};

export type WebsiteTransactionType = "buy" | "rental" | "sell" | "property_management" | null;

export type PropertyRequestInsert = {
  client_id?: string | null;
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  property_id: string | null;
  transaction_type: WebsiteTransactionType;
  status: "pending_assignment";
  preferred_location: string | null;
  budget_range: string | null;
  square_ft: string | null;
  message: string | null;
};

export type PropertyRequestRow = PropertyRequestInsert & {
  id: string;
  assigned_agent_id?: string | null;
  created_at: string;
};

export function normalizePhoneMY(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, "").trim();
  if (!cleaned) return null;
  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.startsWith("00")) return `+${cleaned.slice(2)}`;
  if (cleaned.startsWith("60") && cleaned.length >= 10) return `+${cleaned}`;
  if (cleaned.startsWith("0")) return `+60${cleaned.slice(1)}`;
  return cleaned;
}

function getSupabaseServerConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim();

  if (!url || !key) return null;
  return { url, key };
}

function buildHeaders(key: string, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    ...extra,
  };
  // Legacy JWT keys (eyJ...) require Authorization: Bearer; new sb_secret_ keys use apikey only.
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseServerConfig() !== null;
}

async function supabaseInsert<TRow>(table: string, payload: Record<string, unknown>): Promise<TRow | null> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return null;

  const res = await fetch(`${cfg.url}/rest/v1/${table}`, {
    method: "POST",
    headers: buildHeaders(cfg.key, { Prefer: "return=representation" }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Supabase insert into ${table} failed (${res.status}): ${detail}`);
  }

  const rows = (await res.json()) as TRow[];
  return rows[0] ?? null;
}

/**
 * Upserts a client into `clients` (deduped by normalized phone).
 * Returns null safely if migration 0047 hasn't been applied yet.
 */
export async function upsertClient(input: {
  name: string;
  phone: string;
  email?: string;
  source?: string;
}): Promise<string | null> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return null;

  const phoneNormalized = normalizePhoneMY(input.phone);
  const email = input.email?.trim().toLowerCase() || null;

  try {
    const query = phoneNormalized ? "clients?on_conflict=phone_normalized" : "clients";
    const prefer = phoneNormalized
      ? "resolution=merge-duplicates,return=representation"
      : "return=representation";

    const res = await fetch(`${cfg.url}/rest/v1/${query}`, {
      method: "POST",
      headers: buildHeaders(cfg.key, { Prefer: prefer }),
      body: JSON.stringify({
        name: input.name,
        phone: input.phone || null,
        phone_normalized: phoneNormalized,
        email,
        source: input.source || "website",
        updated_at: new Date().toISOString(),
      }),
    });

    if (!res.ok) return null;
    const rows = (await res.json()) as { id: string }[];
    return rows[0]?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Resolves a website property slug to its Supabase `properties.id` UUID.
 * Returns null safely if migration 0047 or property seeding hasn't run yet.
 */
export async function findPropertyIdBySlug(slug: string): Promise<string | null> {
  const cfg = getSupabaseServerConfig();
  if (!cfg || !slug) return null;

  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/properties?slug=eq.${encodeURIComponent(slug)}&select=id&limit=1`,
      { headers: buildHeaders(cfg.key) },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as { id: string }[];
    return rows[0]?.id ?? null;
  } catch {
    return null;
  }
}

export function insertCareerApplication(
  row: CareerApplicationInsert,
): Promise<CareerApplicationRow | null> {
  return supabaseInsert<CareerApplicationRow>("career_applications", row);
}

export function insertPropertyRequest(
  row: PropertyRequestInsert,
): Promise<PropertyRequestRow | null> {
  return supabaseInsert<PropertyRequestRow>("requests", row);
}
