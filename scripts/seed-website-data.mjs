#!/usr/bin/env node
/**
 * Idempotent seed script for Housus website content in Supabase:
 * 1. Creates public `property-photos` Storage bucket and uploads hero images for the 6 properties.
 * 2. Enriches the 6 `properties` rows (matched by `slug`) with `description`, `developer`,
 *    `unit_types`, `amenities`, `nearest_transit`, and `photos` (public Storage URLs).
 * 3. Seeds the 15 published Google reviews into `agent_reviews` (deduped by client_name + comment).
 *
 * Prerequisites:
 *   - Run `node scripts/seed-initial-data.mjs` first (profiles + 6 base property rows).
 *   - Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
 *
 * Usage:
 *   node scripts/seed-website-data.mjs --dry-run
 *   node scripts/seed-website-data.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const DRY_RUN = process.argv.includes("--dry-run");
const BUCKET = "property-photos";
const AGENT_BUCKET = "agent-photos";
const IMAGE_RE = /\.(png|jpe?g|webp|avif)$/i;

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

function contentTypeFor(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".avif") return "image/avif";
  return "image/jpeg";
}

function compareHeroFiles(a, b) {
  const aHero = /^hero\./i.test(a);
  const bHero = /^hero\./i.test(b);
  if (aHero !== bHero) return aHero ? -1 : 1;
  return a.localeCompare(b, undefined, { numeric: true });
}

function formatBedBath(fp) {
  if (fp.layoutLabel) return fp.layoutLabel;
  const bed = `${fp.bedrooms}${fp.plusOne ? "+1" : ""}${fp.study ? "+Study" : ""} bed`;
  return `${bed} · ${fp.bathrooms} bath`;
}

const PROPERTY_DETAILS = [
  {
    slug: "pavilion-square-luxury-residences",
    heroDir: "assets/pavilion-square-luxury-residences/hero",
    developer: "Pavilion Group",
    nearest_transit: "Monorail Raja Chulan (4 mins / 0.3 km) · MRT Bukit Bintang (5 mins / 0.4 km)",
    description: [
      "Pavilion Square Luxury Residences brings resort living to the heart of Bukit Bintang. Rising 67 storeys with 960 serviced apartments from 504 sq ft studios to 1,272 sq ft suites, it features over 70,000 sq ft of lifestyle facilities including a 118-metre rooftop infinity pool on Level 67.",
      "A dedicated link-bridge connects directly to Pavilion Kuala Lumpur, with Bukit Bintang MRT and Raja Chulan Monorail within walking distance. Expected completion is Q3 2029 on a 99-year leasehold title (expiring 4 October 2122).",
    ].join("\n\n"),
    amenities: [
      "118m rooftop sky infinity pool (Level 67)",
      "15,000 sq ft Sky Wellness floor (Level 63A)",
      "Courtyard Garden (Level 12)",
      "Sky Garden (Level 66)",
      "Indoor gymnasium",
      "Sunken garden",
      "Entertainment room",
      "Dedicated link-bridge to Pavilion Kuala Lumpur",
    ],
    unit_types: [
      { type: "Type A", layout: null, size: 504, units: null, bedBath: "0 bed · 1 bath", parking: null, price: null },
      { type: "Type B1", layout: null, size: 770, units: null, bedBath: "1+Study bed · 1 bath", parking: null, price: null },
      { type: "Type B2", layout: null, size: 772, units: null, bedBath: "1+Study bed · 1 bath", parking: null, price: null },
      { type: "Type C1", layout: null, size: 966, units: null, bedBath: "2 bed · 2 bath", parking: null, price: null },
      { type: "Type C2", layout: null, size: 978, units: null, bedBath: "2+Study bed · 2 bath", parking: null, price: null },
      { type: "Type C3", layout: null, size: 1100, units: null, bedBath: "2+Study bed · 2 bath", parking: null, price: null },
      { type: "Type C4", layout: null, size: 1272, units: null, bedBath: "2+Study bed · 2 bath", parking: null, price: null },
      { type: "Type D", layout: null, size: 1255, units: null, bedBath: "3 bed · 3 bath", parking: null, price: null },
    ],
  },
  {
    slug: "pavilion-square-corporate-suites",
    heroDir: "assets/pavilion-square-corporate-suites/hero",
    developer: "Pavilion Group",
    nearest_transit: "Monorail Raja Chulan (4 mins / 0.3 km) · MRT Bukit Bintang (5 mins / 0.4 km)",
    description: [
      "Pavilion Square Corporate Suites brings 106 strata office suites to the heart of Bukit Bintang's Golden Triangle. Spanning 26 levels with typical suites from 1,093 sq ft to 2,464 sq ft and a 9,770 sq ft executive penthouse on Level 25, the tower pairs a double-volume corporate lobby with a lift destination control system.",
      "A dedicated pedestrian link-bridge connects directly to Pavilion Kuala Lumpur, with on-site retail on Levels 1 and 2 and two basement car park levels. Strata offices of 1,400 sq ft and above include toilet and pantry provisions.",
    ].join("\n\n"),
    amenities: [
      "Double-volume concierge lobby",
      "Covered corporate drop-off",
      "Lift destination control system",
      "On-site retail podium",
      "Link-bridge to Pavilion KL (Level 2)",
      "Basement Car Park B1 & B2",
      "Dedicated M&E floors (Level 3 & 26)",
    ],
    unit_types: [
      { type: "Office 1", layout: "Strata office · WC & pantry (Level 3A–23A)", size: 2464, units: null, bedBath: "Strata office · WC & pantry", parking: null, price: null },
      { type: "Office 2", layout: "Strata office (Level 3A–23A)", size: 1112, units: null, bedBath: "Strata office", parking: null, price: null },
      { type: "Office 3", layout: "Strata office · WC & pantry (Level 3A–23A)", size: 1481, units: null, bedBath: "Strata office · WC & pantry", parking: null, price: null },
      { type: "Office 3A", layout: "Strata office (Level 3A–23A)", size: 1093, units: null, bedBath: "Strata office", parking: null, price: null },
      { type: "Office 5", layout: "Strata office · WC & pantry (Level 12–23A)", size: 1795, units: null, bedBath: "Strata office · WC & pantry", parking: null, price: null },
      { type: "Office 5A", layout: "Strata office · WC & pantry (Level 3A–9 & 11)", size: 1668, units: null, bedBath: "Strata office · WC & pantry", parking: null, price: null },
      { type: "Office 5B", layout: "Strata office · WC & pantry (Level 10)", size: 1426, units: null, bedBath: "Strata office · WC & pantry", parking: null, price: null },
      { type: "Penthouse", layout: "Executive penthouse (Level 25)", size: 9770, units: null, bedBath: "Executive penthouse", parking: null, price: null },
    ],
  },
  {
    slug: "taman-desa-new-residence",
    heroDir: "assets/taman-desa-new-residence/hero",
    developer: "Avaland",
    nearest_transit: "Mid Valley / KL Eco City (10 mins) · KL Sentral (15 mins)",
    description: [
      "On the highest ground in Taman Desa, this residence rises in two towers with just four homes to a floor, each opening onto its own private lift lobby. Living halls that matches the full frontage of a standard terrace house.",
      "Layouts run from 3+1 to 5+1 bedrooms and are designed for pets and wheelchairs. Freehold, ten minutes from Mid Valley.",
    ].join("\n\n"),
    amenities: [
      "Heated saltwater pool",
      "Whirlpool",
      "Pool deck",
      "Pool pavilion",
      "Therapeutic water garden",
      "Sauna & changing room",
      "Wellness pavilion",
      "Open lawn",
      "Gymnasium with Pilates studio (L3)",
      "Play area (L3)",
      "Gazebo (L3)",
      "Children's water play (L3)",
      "Lounge pavilion & function hall (L2)",
      "Reading room (L1)",
      "Terraced gardens (L1)",
      "Mini hiking trail (LG1)",
      "Indoor multi-sport court for badminton & pickleball (LG6)",
      "Pet park (LG6)",
    ],
    unit_types: [
      { type: "Type A1", layout: null, size: 3843, units: null, bedBath: "5+1 bed · 6 bath", parking: null, price: 3650000 },
      { type: "Type A2", layout: null, size: 3843, units: null, bedBath: "5+1 bed · 6 bath", parking: null, price: 3650000 },
      { type: "Type B1", layout: null, size: 3380, units: null, bedBath: "4+1 bed · 6 bath", parking: null, price: 2920000 },
      { type: "Type B2", layout: null, size: 3380, units: null, bedBath: "4+1 bed · 6 bath", parking: null, price: 2920000 },
      { type: "Type C1", layout: null, size: 2896, units: null, bedBath: "3+1 bed · 5 bath", parking: null, price: 2520000 },
      { type: "Type C2", layout: null, size: 2896, units: null, bedBath: "3+1 bed · 5 bath", parking: null, price: 2520000 },
      { type: "Type D1", layout: null, size: 2400, units: null, bedBath: "3+1 bed · 4 bath", parking: null, price: 2150000 },
      { type: "Type D2", layout: null, size: 2400, units: null, bedBath: "3+1 bed · 4 bath", parking: null, price: 2150000 },
      { type: "Type C1+D1", layout: null, size: 5296, units: null, bedBath: "8 bed · 9 bath", parking: null, price: 4670000 },
    ],
  },
  {
    slug: "the-ashbourne",
    heroDir: "assets/the-ashbourne/hero",
    developer: "Paramount Property",
    nearest_transit: "LRT Ampang Park (0.6 km) · MRT Ampang Park (0.7 km)",
    description: [
      "The Ashbourne is a freehold development in Taman U-Thant, a quiet enclave of tree-lined streets, embassies and diplomatic residences, with KLCC and Tun Razak Exchange (TRX) a short drive away. It has 458 homes in two towers on 3.76 acres, and every home has its own private lift lobby, with two private lifts serving every two homes.",
      "Homes range from 1,491 to 2,661 sq ft, with 3 to 4 bedrooms and 2 to 6 car parks. Selected walls between neighbouring units can be opened up to make one larger home for families living across generations. Ampang Park LRT station is 0.6 km away, and the development is GreenRE-certified.",
    ].join("\n\n"),
    amenities: [
      "Heated saltwater 50m pool",
      "Health & wellness centre (sauna & cold plunge)",
      "Club lounges with private pool & jacuzzi",
      "Entertainment room (golf simulator)",
      "Multipurpose hall (badminton & pickleball)",
      "Tennis court (L8)",
      "Half basketball court",
      "Gymnasium (L7)",
      "Yoga deck & lawn",
      "Pet park & grooming room",
      "EV charging bays (14)",
      "Concierge & VIP guest entrance",
    ],
    unit_types: [
      { type: "Type A", layout: null, size: 1491, units: null, bedBath: "3 bed · 2 bath", parking: null, price: 2081000 },
      { type: "Type A1", layout: null, size: 1538, units: null, bedBath: "3 bed · 2 bath", parking: null, price: 2146000 },
      { type: "Type A2", layout: null, size: 1652, units: null, bedBath: "3 bed · 2 bath", parking: null, price: 2304000 },
      { type: "Type A3", layout: null, size: 1607, units: null, bedBath: "3 bed · 2 bath", parking: null, price: 2194000 },
      { type: "Type B", layout: null, size: 1747, units: null, bedBath: "3+Study bed · 3 bath", parking: null, price: 2546000 },
      { type: "Type C", layout: null, size: 2273, units: null, bedBath: "3+1 bed · 5 bath", parking: null, price: 3297000 },
      { type: "Type C1", layout: null, size: 2273, units: null, bedBath: "3+1 bed · 5 bath", parking: null, price: 3411000 },
      { type: "Type D", layout: null, size: 2661, units: null, bedBath: "4+1 bed · 5 bath", parking: null, price: 3979000 },
    ],
  },
  {
    slug: "imperial-residences",
    heroDir: "assets/damansara-height/imperial-residences/hero",
    developer: "Pavilion Group",
    nearest_transit: "Pavilion Damansara Heights MRT (connected)",
    description: [
      "Imperial Residences is the most exclusive residential tower in Pavilion Damansara Heights, with 154 homes across 50 storeys in a North Wing and a South Wing. It sits directly above the Pavilion Damansara Heights MRT station and Pavilion Lifestyle Mall, which has over 1 million sq ft of shopping and dining. Every home has its own private lift lobby, a lanai with an open outdoor view, and Pavilion's concierge service.",
      "Homes range from 3,369 to 4,090 sq ft on levels 8 to 45, facing Damansara Heights, the KL city skyline, or Bangsar, and every bedroom has its own bathroom. Levels 46 to 48 hold the 7,438 sq ft Imperial Penthouses with five ensuite bedrooms. Residents have two facility floors: The Courtyard on Level 6 and The Clouds on Level 50, with a heated lap pool.",
    ].join("\n\n"),
    amenities: [
      "Heated lap pool (Level 50)",
      "Leisure pool & children's pool (Level 6)",
      "Aqua gym",
      "Sky terrace & Sky lounge",
      "Club Lounge & Social Sphere",
      "Function room with gourmet kitchen",
      "Gymnasium",
      "Dance & yoga studio",
      "Therapy room, sauna & steam room",
      "Terrace BBQ",
    ],
    unit_types: [
      { type: "Type H1", layout: null, size: 3369, units: null, bedBath: "4 bed · 4 bath", parking: null, price: null },
      { type: "Type H1a", layout: null, size: 3369, units: null, bedBath: "3+Study bed · 4 bath", parking: null, price: 6300000 },
      { type: "Type H2", layout: null, size: 4090, units: null, bedBath: "4 bed · 4 bath", parking: null, price: null },
      { type: "Type H2a", layout: null, size: 4090, units: null, bedBath: "4 bed · 4 bath", parking: null, price: null },
      { type: "Type IR1 Penthouse", layout: null, size: 7438, units: null, bedBath: "5 bed · 5 bath", parking: null, price: null },
    ],
  },
  {
    slug: "royal-suites",
    heroDir: "assets/damansara-height/royal-suites/hero",
    developer: "Pavilion Group",
    nearest_transit: "Pavilion Damansara Heights MRT (direct access)",
    description: [
      "Royal Suites (Tower RC) is a 51-storey residential tower in Pavilion Damansara Heights offering 490 units — a mix of suites, compact 1- and 2-bedroom layouts, and dual-key residences designed for both own-stay and investment. It is the closest residential tower to the Pavilion Damansara Heights MRT Station and features a grand residents' lobby, dedicated drop-off, and on-demand concierge services.",
      "Units range from 452 sq ft suites to 1,679 sq ft dual-key homes across the Low Zone (Levels 8–29) and High Zone (Levels 30–49), with panoramic views overlooking KL City, Bukit Kiara, and Bangsar. Residents enjoy two dedicated facilities floors — The Palms on Level 6 and The Skies on Level 51 — and every residence comes equipped with branded appliances and fittings.",
    ].join("\n\n"),
    amenities: [
      "Heated lap pool (Level 51)",
      "Lap pool & children's pool (Level 6)",
      "Aqua gym",
      "Sky terrace & Sky lounge",
      "Social Sphere & game room",
      "Function room with gourmet kitchen",
      "Gymnasium",
      "Dance / yoga studio",
      "Therapy room, sauna & steam room",
      "Terrace BBQ",
    ],
    unit_types: [
      { type: "Type S1", layout: "Suite · 1 bath", size: 452, units: null, bedBath: "Suite · 1 bath", parking: null, price: null },
      { type: "Type S2", layout: "Suite (1 bed) · 1 bath", size: 538, units: null, bedBath: "Suite (1 bed) · 1 bath", parking: null, price: null },
      { type: "Type J1", layout: null, size: 635, units: null, bedBath: "1+Study bed · 1 bath", parking: null, price: null },
      { type: "Type J3", layout: null, size: 743, units: null, bedBath: "2 bed · 2 bath", parking: null, price: null },
      { type: "Type J2", layout: null, size: 753, units: null, bedBath: "1+Study bed · 2 bath", parking: null, price: null },
      { type: "Type J4", layout: null, size: 850, units: null, bedBath: "1+Study bed · 2 bath", parking: null, price: null },
      { type: "Type M1", layout: null, size: 1119, units: null, bedBath: "2+Study bed · 2 bath", parking: null, price: null },
      { type: "Type DK1", layout: "2 bed + 1 studio (Dual Key) · 3 bath", size: 1302, units: null, bedBath: "2 bed + 1 studio (Dual Key) · 3 bath", parking: null, price: null },
      { type: "Type M2", layout: null, size: 1550, units: null, bedBath: "3+Study bed · 2 bath", parking: null, price: null },
      { type: "Type DK2", layout: "2 bed + 1 study + 1 studio (Dual Key) · 3 bath", size: 1679, units: null, bedBath: "2 bed + 1 study + 1 studio (Dual Key) · 3 bath", parking: null, price: null },
    ],
  },
];

// 15 Google reviews from data/reviews.ts.
// Note: agent_reviews.agent_id is NOT NULL; general Housus reviews without a named agent are attributed to Melvin Teh.
const REVIEWS = [
  {
    client_name: "JW How",
    agentName: "Daryl Toh Chen Chien",
    comment:
      "We had a good time viewing a few properties with Daryl and Isabel until my husband and I eventually found a property that we can now call home. Both Daryl and Isabel were very patient and professional through the whole property purchase process and most importantly, they are a lovely couple who are not pushy.",
  },
  {
    client_name: "joanne ulrica",
    agentName: "Daryl Toh Chen Chien",
    comment:
      "We had a wonderful experience working with Daryl and Isabel. They were attentive, knowledgeable and genuinely took the time to understand our needs and preferences. Throughout the entire process, they provided honest advice and made everything smooth and stress-free. What we appreciated most was their sincerity and no-pressure approach. Highly recommended to anyone looking for their next home!",
  },
  {
    client_name: "mariam ismail",
    agentName: "Christine Cheng",
    comment:
      "Christine is an excellent property agent. She is knowledgeable, responsive and always on the ball. She understands the property market well, is quick to answer any questions, and keeps you updated throughout the process. I would highly recommend her if you are looking for someone reliable.",
  },
  {
    client_name: "Seng Kean Tan",
    agentName: "Christine Cheng",
    comment:
      "Housus helped us found a place call home, where a beautiful chapter will begin. Special shout-out to Christine and Melvin for going above and beyond. Thank you for making the journey so meaningful for my family and I",
  },
  {
    client_name: "Christian Chia",
    agentName: "Melvin Teh",
    comment:
      "Most trusted service we’ve experienced so far when it comes to property hunting. They don’t sell houses… rather, they help families find their dream home. Responsible, genuine and trustworthy!",
  },
  {
    client_name: "Lucas Ooi",
    agentName: "Melvin Teh",
    comment: "Prompt fast and knowlegeable",
  },
  {
    client_name: "Nur Suhadah",
    agentName: "Melvin Teh",
    comment:
      "Melvin and Christine have been incredibly sincere and personal throughout the whole process of helping me find a home. They genuinely took the time to understand what I was looking for and made everything so much easier. If you’re looking to buy a property in Malaysia, I would highly recommend Housus Real Estate!",
  },
  {
    client_name: "kyle ng",
    agentName: "Jonathan Cheng",
    comment: "Johnathan was very helpful and supportive in guiding me all the way from start to post-sale",
  },
  {
    client_name: "WD Tan",
    agentName: "Christine Cheng",
    comment:
      "Professionalism and reliability are qualities clients seek in a real estate agent to ensure a smooth transaction process. That is why I engaged Christine Cheng from Housus. She is experienced and has extensive knowledge in real estate and market trends. I feel that she is the best realtor and ensured we had the best deal for our home. Her service is personalised and the viewings, negotiations and paperwork were done efficiently leading to a seamless experience. If you are looking for a realtor that delivers outstanding service, look for Christine Cheng!",
  },
  {
    client_name: "wil wu",
    agentName: "Jonathan Cheng",
    comment: "Jonathan are friendly and well explain to every single details ,if any questions also reply very fast!!",
  },
  {
    client_name: "Ali Noudoostbeni",
    agentName: "Jonathan Cheng",
    comment:
      "I had a very positive experience dealing with Mr. Jonathan Cheng. He is honest, punctual, professional, and extremely cooperative throughout the entire process. His insightful knowledge of the property market and the detailed information he shared helped me tremendously in making the right decision when purchasing my property. What I appreciated most was his transparency and willingness to help, without putting any pressure on me. He was always responsive, patient with my questions, and reliable whenever I needed his assistance. I would highly recommend Mr. Jonathan Cheng to anyone looking for a trustworthy and knowledgeable property professional. Thank you, Jonathan, for all your support and guidance!",
  },
  {
    client_name: "HP Wu",
    agentName: "Jonathan Cheng",
    comment:
      "Good service and very helpful. Received a lot of advice from Jonathan, and finally found the dream home in KL!",
  },
  {
    client_name: "Faith Yoshimi Sakai",
    agentName: "Christine Cheng",
    comment:
      "Christine Cheng from Housus came highly recommended by friends who had worked with her before, and I’m really glad I reached out to her. Christine is very knowledgeable about the different projects and took the time to really understand what I was looking for. I never felt pressured or that she was simply trying to sell me something. She personally brought me around, explained everything clearly, answered all my questions and was always there to help throughout the process. Even with a tight timeline, she made sure everything was taken care of and the purchase went smoothly. Thank you Christine for making the whole experience so easy and for being so helpful and genuine throughout. I really appreciate it!",
  },
  {
    client_name: "uma ravinthran",
    agentName: "Christine Cheng",
    comment:
      "It gives me great pleasure to recommend Christine, whom we first came to know when she assisted our family with the purchase of a property in Kuala Lumpur. Throughout the process, Christine impressed us with her professionalism, patience and genuine willingness to help. She has an excellent understanding of the Kuala Lumpur property market and was always generous in sharing her knowledge and perspective. We particularly valued her openness and honesty — her advice was thoughtful, balanced and always given with our interests in mind. What I appreciate most about Christine is the personal care she brings to her work. Even after the property purchase was completed, she continued to make herself available whenever we needed assistance or guidance. She has helped us on many occasions with matters that went well beyond what would ordinarily be expected of a property agent. Over time, Christine has become much more than our property consultant; she has become a dear family friend whom we trust and value. I am delighted that she has now established her own property consultancy and agency business. With her knowledge, integrity, responsiveness and genuine commitment to her clients, I am confident that she will continue to serve them exceptionally well. I wish Christine every success in this new chapter and would warmly recommend her to anyone looking for trustworthy and professional property advice in Kuala Lumpur.",
  },
  {
    client_name: "Ravinthran Arumugam",
    agentName: "Christine Cheng",
    comment:
      "I have had the pleasure of knowing Christine since she assisted me with the purchase of my property in Kuala Lumpur, and I am very pleased to recommend her as she embarks on this new chapter with her own property consultancy and agency business. From the outset, I found Christine to be knowledgeable, professional and refreshingly candid. She has an excellent understanding of the KL property market and, importantly, is prepared to offer an honest and considered view rather than simply tell a client what they may want to hear. I found her advice and insights invaluable when making my property decision. Christine is also exceptionally responsive and dependable. Her commitment does not end when a transaction is completed. She has continued to assist me on numerous occasions, including with matters that were well beyond the normal responsibilities of a property agent. That willingness to help, without hesitation or expectation, says a great deal about her character and approach to her clients. What started as a professional relationship has developed into a friendship with our family, built on trust and mutual respect. In a business where integrity, knowledge and reliability matter enormously, Christine possesses all three. I have been very fortunate to have had her guidance and support and would readily recommend her to anyone considering a property purchase or investment in Kuala Lumpur. My very best wishes to Christine for every success in her new venture.",
  },
];

const AGENT_PHOTOS = [
  // Existing 10 local photos
  { name: "Melvin Teh", file: "Placeholder-assets/melvin-teh.png" },
  { name: "Christine Cheng", file: "Placeholder-assets/christine-cheng.jpg" },
  { name: "Jonathan Cheng", file: "Placeholder-assets/jonathan-cheng.jpg" },
  { name: "Daphne Poh Cing-Vern", file: "Placeholder-assets/agents/daphne.jpg" },
  { name: "Daryl Toh Chen Chien", file: "Placeholder-assets/agents/daryl-toh.webp" },
  { name: "Ee Vonne Lim", file: "Placeholder-assets/agents/ee-vonne-lim.jpg" },
  { name: "Kathleen Choong", file: "Placeholder-assets/agents/kathleen-choong.webp" },
  { name: "Lee Gy Zhe (Isaac)", file: "Placeholder-assets/agents/isaac-lee.jpg" },
  { name: "Rachael Koh", file: "Placeholder-assets/agents/rachael-koh.jpg" },
  { name: "Sheena Monterio", file: "Placeholder-assets/agents/sheena-monterio.jpg" },
  { name: "Zarina Suleymanova", file: "Placeholder-assets/agents/zarina-suleymanova.jpg" },
  // Newly downloaded 6 passport photos from Google Drive (Master Agent List only)
  { name: "Tan Chee Yun (Isabel)", file: "Placeholder-assets/agents/isabel-tan.jpg" },
  { name: "Ng Jo-Lyn", file: "Placeholder-assets/agents/jolyn-ng.jpg" },
  { name: "Joshua", file: "Placeholder-assets/agents/joshua.jpg" },
  { name: "Mani Mala A/P Ponnampalam", file: "Placeholder-assets/agents/mani-mala.png" },
  { name: "Michelle Lim", file: "Placeholder-assets/agents/michelle-lim.png" },
  { name: "Rhyss", file: "Placeholder-assets/agents/rhyss.png" },
  { name: "Jason Yap Jia Wey", file: "Placeholder-assets/agents/jason-yap.webp" },
];

async function ensureBucket(bucketName = BUCKET) {
  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (error) throw new Error(`Failed listing buckets: ${error.message}`);
  if (buckets.some((b) => b.name === bucketName)) {
    console.log(`[storage] bucket "${bucketName}" already exists`);
    return;
  }
  if (DRY_RUN) {
    console.log(`[storage] WOULD CREATE public bucket "${bucketName}"`);
    return;
  }
  const { error: createErr } = await supabase.storage.createBucket(bucketName, { public: true });
  if (createErr) throw new Error(`Failed creating bucket "${bucketName}": ${createErr.message}`);
  console.log(`[storage] created public bucket "${bucketName}"`);
}

async function uploadHeroPhotos(slug, relHeroDir) {
  const absDir = path.resolve(process.cwd(), relHeroDir);
  if (!fs.existsSync(absDir)) {
    console.warn(`[storage] missing hero dir for ${slug}: ${relHeroDir}`);
    return [];
  }
  const files = fs
    .readdirSync(absDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith(".") && IMAGE_RE.test(e.name))
    .map((e) => e.name)
    .sort(compareHeroFiles);

  const urls = [];
  for (const file of files) {
    const objectPath = `${slug}/${file}`;
    if (DRY_RUN) {
      console.log(`[storage] WOULD UPLOAD ${objectPath}`);
      urls.push(`${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${objectPath}`);
      continue;
    }
    const buf = fs.readFileSync(path.join(absDir, file));
    const { error } = await supabase.storage.from(BUCKET).upload(objectPath, buf, {
      contentType: contentTypeFor(file),
      upsert: true,
    });
    if (error) throw new Error(`Failed uploading ${objectPath}: ${error.message}`);
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
    urls.push(data.publicUrl);
  }
  console.log(`[storage] ${slug}: ${urls.length} hero photo(s) ready`);
  return urls;
}

async function seedProperties() {
  for (const item of PROPERTY_DETAILS) {
    const photos = await uploadHeroPhotos(item.slug, item.heroDir);
    const payload = {
      developer: item.developer,
      nearest_transit: item.nearest_transit,
      description: item.description,
      amenities: item.amenities,
      unit_types: item.unit_types,
      ...(photos.length > 0 ? { photos } : {}),
    };

    if (DRY_RUN) {
      console.log(
        `[property] WOULD UPDATE ${item.slug} (unit_types=${item.unit_types.length}, amenities=${item.amenities.length}, photos=${photos.length})`,
      );
      continue;
    }

    const { data: updated, error } = await supabase
      .from("properties")
      .update(payload)
      .eq("slug", item.slug)
      .select("id")
      .maybeSingle();

    if (error) throw new Error(`Failed updating property ${item.slug}: ${error.message}`);
    if (!updated) {
      console.warn(`[property] WARNING: slug "${item.slug}" not found in properties table — run seed-initial-data.mjs first`);
    } else {
      console.log(
        `[property] enriched ${item.slug} (unit_types=${item.unit_types.length}, amenities=${item.amenities.length}, photos=${photos.length})`,
      );
    }
  }
}

async function seedReviews() {
  const { data: profiles, error: profErr } = await supabase.from("profiles").select("id, name");
  if (profErr) throw new Error(`Failed fetching profiles: ${profErr.message}`);
  const profileByName = new Map((profiles ?? []).map((p) => [p.name.toLowerCase(), p.id]));

  const { data: existing, error: revErr } = await supabase
    .from("agent_reviews")
    .select("client_name, comment");
  if (revErr) throw new Error(`Failed fetching existing agent_reviews: ${revErr.message}`);
  const existingKeys = new Set(
    (existing ?? []).map((r) => `${r.client_name.toLowerCase()}::${(r.comment ?? "").trim()}`),
  );

  let inserted = 0;
  let skipped = 0;

  for (const r of REVIEWS) {
    const key = `${r.client_name.toLowerCase()}::${r.comment.trim()}`;
    if (existingKeys.has(key)) {
      skipped++;
      continue;
    }

    const agentId = profileByName.get(r.agentName.toLowerCase());
    if (!agentId) {
      console.warn(`[review] WARNING: agent "${r.agentName}" not found in profiles; skipping "${r.client_name}"`);
      continue;
    }

    if (DRY_RUN) {
      console.log(`[review] WOULD INSERT "${r.client_name}" -> ${r.agentName}`);
      inserted++;
      continue;
    }

    const { error: insErr } = await supabase.from("agent_reviews").insert({
      agent_id: agentId,
      client_name: r.client_name,
      stars: 5,
      comment: r.comment,
      is_published: true,
    });
    if (insErr) throw new Error(`Failed inserting review for "${r.client_name}": ${insErr.message}`);
    inserted++;
  }

  console.log(`[reviews] inserted=${inserted}, skipped=${skipped} (total=${REVIEWS.length})`);
}

async function seedAgentPhotos() {
  const { data: profiles, error: profErr } = await supabase
    .from("profiles")
    .select("id, name, agent_details!agent_details_profile_id_fkey(photo_url)");
  if (profErr) throw new Error(`Failed fetching profiles for photos: ${profErr.message}`);

  const profileByName = new Map((profiles ?? []).map((p) => [p.name.toLowerCase(), p]));

  let updated = 0;
  let skipped = 0;

  for (const item of AGENT_PHOTOS) {
    const profile = profileByName.get(item.name.toLowerCase());
    if (!profile) {
      console.warn(`[agent-photo] WARNING: profile "${item.name}" not found`);
      continue;
    }
    if (profile.agent_details?.photo_url) {
      skipped++;
      continue;
    }

    const absFile = path.resolve(process.cwd(), item.file);
    if (!fs.existsSync(absFile)) {
      console.warn(`[agent-photo] WARNING: missing local file ${item.file}`);
      continue;
    }

    const objectPath = path.basename(item.file);
    if (DRY_RUN) {
      console.log(`[agent-photo] WOULD UPLOAD ${objectPath} -> ${item.name}`);
      updated++;
      continue;
    }

    const buf = fs.readFileSync(absFile);
    const { error: upErr } = await supabase.storage.from(AGENT_BUCKET).upload(objectPath, buf, {
      contentType: contentTypeFor(objectPath),
      upsert: true,
    });
    if (upErr) throw new Error(`Failed uploading ${objectPath}: ${upErr.message}`);

    const { data: pub } = supabase.storage.from(AGENT_BUCKET).getPublicUrl(objectPath);
    const { error: detErr } = await supabase
      .from("agent_details")
      .update({ photo_url: pub.publicUrl })
      .eq("profile_id", profile.id);
    if (detErr) throw new Error(`Failed updating photo_url for ${item.name}: ${detErr.message}`);

    console.log(`[agent-photo] set photo_url for ${item.name} -> ${objectPath}`);
    updated++;
  }

  console.log(`[agent-photos] updated=${updated}, skipped=${skipped} (total=${AGENT_PHOTOS.length})`);
}

async function main() {
  console.log(DRY_RUN ? "=== DRY RUN ===" : "=== SEEDING WEBSITE DATA TO SUPABASE ===");
  await ensureBucket(BUCKET);
  await ensureBucket(AGENT_BUCKET);
  await seedProperties();
  await seedReviews();
  await seedAgentPhotos();
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
