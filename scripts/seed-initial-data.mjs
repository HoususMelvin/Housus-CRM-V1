#!/usr/bin/env node
/**
 * Idempotent seed script for Housus Supabase database:
 * - 6 verified new-launch properties (matched by `slug`)
 * - 22 Housus agents from the Master Agent List (auth.users + profiles + agent_details)
 *
 * Prerequisites:
 *   - Run migrations 0045_agent_ren_number.sql and 0047_clients_table_and_property_management.sql first.
 *   - Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
 *
 * Usage:
 *   node scripts/seed-initial-data.mjs --dry-run
 *   node scripts/seed-initial-data.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const DRY_RUN = process.argv.includes("--dry-run");

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const raw of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const idx = line.indexOf("=");
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEFAULT_AREAS = ["Bukit Bintang", "Damansara Heights", "Taman Desa", "U-Thant", "KLCC", "Bangsar", "Mont Kiara"];

const AGENTS = [
  { name: "Melvin Teh", phone: "011-27386188", email: "Melvin@housus.co", role: "admin", ren_number: "REN 82343", coverage_areas: DEFAULT_AREAS },
  { name: "Christine Cheng", phone: "017-6269399", email: "Christine@housus.co", role: "agent", ren_number: "REN 69002", coverage_areas: DEFAULT_AREAS },
  { name: "Jonathan Cheng", phone: "012-6728823", email: "Joncheng@housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Daphne Poh Cing-Vern", phone: "012-2196448", email: "daphne.poh@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Mani Mala A/P Ponnampalam", phone: "012-5153982", email: "mani.mala@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Tan Chee Yun (Isabel)", phone: "013-3487468", email: "isabel.tan@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Daryl Toh Chen Chien", phone: "019-3179883", email: "daryl.toh@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Zarina Suleymanova", phone: "019-2223915", email: "zarina.suleymanova@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Ng Jo-Lyn", phone: "012-6135927", email: "jolyn.ng@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Ng Li Zhung", phone: "012-3557948", email: "lizhung.ng@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Jason Yap Jia Wey", phone: "011-54542768", email: "jason.yap@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Lee Gy Zhe (Isaac)", phone: "017-6109727", email: "isaac.lee@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Michelle Lim", phone: "019-2353696", email: "michelle.lim@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Sheena Monterio", phone: "012-6968441", email: "sheena.madonna@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Rachael Koh", phone: "018-6605338", email: "rachael.koh@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Ee Vonne Lim", phone: "012-3230551", email: "eevonne.lim@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Edmund", phone: "016-6645297", email: "edmund@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Kathleen Choong", phone: "012-2248823", email: "kathleen.choong@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Joshua", phone: "018-9123350", email: "joshua@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Alexender Cheng", phone: "012-2448823", email: "alexender.cheng@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Joseph Oon", phone: "011-24274236", email: "joseph.oon@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
  { name: "Rhyss", phone: "019-3155677", email: "rhyss@pending.housus.co", role: "agent", ren_number: null, coverage_areas: DEFAULT_AREAS },
];

const PROPERTIES = [
  {
    slug: "pavilion-square-luxury-residences",
    title: "Pavilion Square Luxury Residences",
    area: "Bukit Bintang",
    price: 1319000,
    price_max: 5409000,
    size: 504,
    bedrooms: 3,
    tenure: "Leasehold",
    completion_stage: "Q3 2029",
    highlight: "118m rooftop sky infinity pool & direct link-bridge to Pavilion KL",
    listing_category: "new_development",
    verification_status: "verified",
    status: "available",
    is_featured: true,
    agentEmail: "Christine@housus.co",
  },
  {
    slug: "pavilion-square-corporate-suites",
    title: "Pavilion Square Corporate Suites",
    area: "Bukit Bintang",
    price: 1200000,
    price_max: 4800000,
    size: 1093,
    bedrooms: 0,
    tenure: "Leasehold",
    completion_stage: "Q3 2029",
    highlight: "106 strata office suites with dedicated link-bridge to Pavilion KL",
    listing_category: "new_development",
    verification_status: "verified",
    status: "available",
    is_featured: true,
    agentEmail: "Christine@housus.co",
  },
  {
    slug: "taman-desa-new-residence",
    title: "Taman Desa New Residence",
    area: "Taman Desa",
    price: 2150000,
    price_max: 3900000,
    size: 2400,
    bedrooms: 5,
    tenure: "Freehold",
    completion_stage: "1Q 2031",
    highlight: "Freehold, low-density homes on the highest point of Taman Desa",
    listing_category: "new_development",
    verification_status: "verified",
    status: "available",
    is_featured: true,
    agentEmail: "Melvin@housus.co",
  },
  {
    slug: "the-ashbourne",
    title: "The Ashbourne",
    area: "U-Thant",
    price: 2081000,
    price_max: 4274000,
    size: 1491,
    bedrooms: 4,
    tenure: "Freehold",
    completion_stage: "To be confirmed",
    highlight: "Freehold homes in the embassy enclave of U-Thant, 600 m from Ampang Park LRT",
    listing_category: "new_development",
    verification_status: "verified",
    status: "available",
    is_featured: true,
    agentEmail: "Melvin@housus.co",
  },
  {
    slug: "imperial-residences",
    title: "Imperial Residences",
    area: "Damansara Heights",
    price: 6300000,
    price_max: 6300000,
    size: 3369,
    bedrooms: 5,
    tenure: "Freehold",
    completion_stage: "To be confirmed",
    highlight: "154 residences above the Pavilion Damansara Heights MRT station and mall",
    listing_category: "new_development",
    verification_status: "verified",
    status: "available",
    is_featured: true,
    agentEmail: "Melvin@housus.co",
  },
  {
    slug: "royal-suites",
    title: "Royal Suites",
    area: "Damansara Heights",
    price: null,
    price_max: null,
    size: 452,
    bedrooms: 3,
    tenure: "Freehold",
    completion_stage: "To be confirmed",
    highlight: "490 residences across 51 storeys, closest tower to Pavilion Damansara Heights MRT",
    listing_category: "new_development",
    verification_status: "verified",
    status: "available",
    is_featured: true,
    agentEmail: "Christine@housus.co",
  },
];

async function main() {
  console.log(DRY_RUN ? "=== DRY RUN ===" : "=== SEEDING HOUSUS SUPABASE ===");

  // 1. Fetch existing auth users
  const { data: usersData, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 200 });
  if (listErr) throw listErr;
  const userByEmail = new Map(
    (usersData?.users ?? []).map((u) => [(u.email ?? "").toLowerCase(), u]),
  );

  const profileIdByEmail = new Map();

  for (const agent of AGENTS) {
    const emailLower = agent.email.toLowerCase();
    const existingUser = userByEmail.get(emailLower);

    if (DRY_RUN) {
      console.log(`[agent] ${existingUser ? "EXISTS" : "CREATE"} ${agent.name} (${agent.role}) <${agent.email}> ${agent.phone}`);
      continue;
    }

    const isPending = emailLower.endsWith("@pending.housus.co");
    let userId = existingUser?.id;
    if (!userId) {
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: agent.email,
        email_confirm: !isPending,
        user_metadata: { name: agent.name },
      });
      if (createErr) throw new Error(`Failed creating auth user ${agent.email}: ${createErr.message}`);
      userId = created.user.id;
      console.log(`[auth] created ${agent.name} <${agent.email}>`);
    }

    profileIdByEmail.set(emailLower, userId);

    const { error: profErr } = await supabase.from("profiles").upsert(
      {
        id: userId,
        role: agent.role,
        name: agent.name,
        phone: agent.phone,
        email: agent.email,
        status: isPending ? "unassigned" : "active",
      },
      { onConflict: "id" },
    );
    if (profErr) throw new Error(`Failed upserting profile ${agent.name}: ${profErr.message}`);

    const { error: detErr } = await supabase.from("agent_details").upsert(
      {
        profile_id: userId,
        coverage_areas: agent.coverage_areas,
        specialties: ["Residential", "Luxury"],
        ren_number: agent.ren_number,
      },
      { onConflict: "profile_id" },
    );
    if (detErr) throw new Error(`Failed upserting agent_details ${agent.name}: ${detErr.message}`);
  }

  console.log(`Agents processed: ${AGENTS.length}`);

  // 2. Seed the 6 properties
  for (const prop of PROPERTIES) {
    const { agentEmail, ...row } = prop;
    const listedBy = profileIdByEmail.get(agentEmail.toLowerCase()) ?? null;

    if (DRY_RUN) {
      console.log(`[property] UPSERT ${row.slug} (${row.area}) -> agent ${agentEmail}`);
      continue;
    }

    const { data: existingProp, error: findErr } = await supabase
      .from("properties")
      .select("id")
      .eq("slug", row.slug)
      .maybeSingle();
    if (findErr) throw new Error(`Failed checking property ${row.slug}: ${findErr.message}`);

    const payload = { ...row, listed_by_agent_id: listedBy };
    const { error: propErr } = existingProp
      ? await supabase.from("properties").update(payload).eq("id", existingProp.id)
      : await supabase.from("properties").insert(payload);
    if (propErr) throw new Error(`Failed saving property ${row.slug}: ${propErr.message}`);
    console.log(`[property] ${existingProp ? "updated" : "inserted"} ${row.slug}`);
  }

  console.log(`Properties processed: ${PROPERTIES.length}`);
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
