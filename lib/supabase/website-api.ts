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

export type PropertyRequestInsert = {
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  property_id: string | null;
  transaction_type: "buy" | "rental" | "sell";
  status: "pending_assignment";
  preferred_location: string | null;
  budget_range: string | null;
  square_ft: string | null;
  message: string | null;
};

export type PropertyRequestRow = PropertyRequestInsert & {
  id: string;
  created_at: string;
};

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

export function isSupabaseConfigured(): boolean {
  return getSupabaseServerConfig() !== null;
}

async function supabaseInsert<TRow>(table: string, payload: Record<string, unknown>): Promise<TRow | null> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return null;

  const headers: Record<string, string> = {
    apikey: cfg.key,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  // Legacy JWT keys (eyJ...) require Authorization: Bearer; new sb_secret_ keys use apikey only.
  if (cfg.key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${cfg.key}`;
  }

  const res = await fetch(`${cfg.url}/rest/v1/${table}`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Supabase insert into ${table} failed (${res.status}): ${detail}`);
  }

  const rows = (await res.json()) as TRow[];
  return rows[0] ?? null;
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
