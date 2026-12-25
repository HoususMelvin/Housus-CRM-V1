import type { StaticImageData } from "next/image";

import melvin from "@assets/melvin-teh.jpg";
import christine from "@assets/christine-cheng.jpg";
import jonathan from "@assets/jonathan-cheng.jpg";
import daryl from "@assets/agents/daryl-toh.webp";
import rachael from "@assets/agents/rachael-koh.jpg";
import zarina from "@assets/agents/zarina-suleymanova.jpg";
import sheena from "@assets/agents/sheena-monterio.jpg";
import eeVonne from "@assets/agents/ee-vonne-lim.jpg";
import isaac from "@assets/agents/isaac-lee.jpg";
import daphne from "@assets/agents/daphne.jpg";
import kathleen from "@assets/agents/kathleen-choong.webp";
import jason from "@assets/agents/jason-yap.webp";

export type Agent = {
  name: string;
  aliases?: string[];
  role: string;
  photo: StaticImageData;
  phone?: string;
  email?: string;
  ren?: string; // real REN licence number; agents without one show the placeholder
  photoBg?: string; // background colour to match studio backdrop on aspect-[4/3] cards
};

type AgentContact = {
  name: string;
  aliases?: string[];
  phones: string[];
};

const AGENT_CONTACTS: AgentContact[] = [
  { name: "Melvin Teh", phones: ["011-27386188"] },
  { name: "Christine Cheng", phones: ["017-6269399"] },
  { name: "Jonathan Cheng", aliases: ["Johnathan"], phones: ["012-6728823"] },
  { name: "Daryl Toh", aliases: ["Daryl Toh Chen Chien"], phones: ["019-3179883"] },
  { name: "Daphne Poh", aliases: ["Daphne Poh Cing-Vern"], phones: ["012-2196448"] },
  { name: "Mani Mala A/P Ponnampalam", aliases: ["Mani Mala"], phones: ["012-5153982", "016-2025725"] },
  { name: "Isabel Tan", aliases: ["Tan Chee Yun (Isabel)", "Tan Chee Yun"], phones: ["013-3487468"] },
  { name: "Zarina Suleymanova", phones: ["019-2223915"] },
  { name: "Ng Jo-Lyn", phones: ["012-6135927"] },
  { name: "Ng Li Zhung", phones: ["012-3557948"] },
  { name: "Jason Yap", aliases: ["Jason Yap Jia Wey"], phones: ["011-54542768"] },
  { name: "Isaac Lee", aliases: ["Lee Gy Zhe (Isaac)", "Lee Gy Zhe"], phones: ["017-6109727"] },
  { name: "Michelle Lim", phones: ["019-2353696"] },
  { name: "Sheena Monterio", phones: ["012-6968441"] },
  { name: "Rachael Koh", phones: ["018-6605338"] },
  { name: "Ee Vonne Lim", phones: ["012-3230551"] },
  { name: "Edmund", phones: ["016-6645297"] },
  { name: "Kathleen Choong", phones: ["012-2248823"] },
  { name: "Joshua", phones: ["018-9123350"] },
  { name: "Alexender Cheng", phones: ["012-2448823"] },
  { name: "Joseph Oon", phones: ["011-24274236"] },
  { name: "Rhyss Chung", aliases: ["Rhyss"], phones: ["019-3155677"] },
];

function matchesAgentName(entry: { name: string; aliases?: string[] }, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  if (entry.name.toLowerCase() === q) return true;
  return entry.aliases?.some((a) => a.toLowerCase() === q) ?? false;
}

export function getAgentPhones(name: string): string[] {
  return AGENT_CONTACTS.find((c) => matchesAgentName(c, name))?.phones ?? [];
}

export function findStaticAgent(name: string): Agent | undefined {
  return agents.find((a) => matchesAgentName(a, name));
}

export const agents: Agent[] = [
  {
    name: "Melvin Teh",
    role: "Co-Founder | Director of Strategy & Operations",
    photo: melvin,
    phone: "011-27386188",
    email: "Melvin@housus.co",
    ren: "REN 82343",
  },
  {
    name: "Christine Cheng",
    role: "Co-Founder | Director of Revenue",
    photo: christine,
    phone: "017-6269399",
    email: "Christine@housus.co",
    ren: "REN 69002",
  },
  {
    name: "Jonathan Cheng",
    aliases: ["Johnathan"],
    role: "Co-Founder | Director of Business Development",
    photo: jonathan,
    phone: "012-6728823",
    email: "Joncheng@housus.co",
  },
  // Passport photos from src/assets/Agent_s Info (main folder, 2 Dec).
  { name: "Daryl Toh", aliases: ["Daryl Toh Chen Chien"], role: "Housus Real Estate", photo: daryl, phone: "019-3179883" },
  { name: "Rachael Koh", role: "Housus Real Estate", photo: rachael, phone: "018-6605338" },
  { name: "Zarina Suleymanova", role: "Housus Real Estate", photo: zarina, phone: "019-2223915" },
  { name: "Sheena Monterio", role: "Housus Real Estate", photo: sheena, phone: "012-6968441" },
  { name: "Ee Vonne Lim", role: "Housus Real Estate", photo: eeVonne, phone: "012-3230551" },
  { name: "Isaac Lee", aliases: ["Lee Gy Zhe (Isaac)", "Lee Gy Zhe"], role: "Housus Real Estate", photo: isaac, phone: "017-6109727" },
  { name: "Daphne Poh", aliases: ["Daphne Poh Cing-Vern"], role: "Housus Real Estate", photo: daphne, phone: "012-2196448" },
  { name: "Kathleen Choong", role: "Housus Real Estate", photo: kathleen, phone: "012-2248823" },
  { name: "Jason Yap", aliases: ["Jason Yap Jia Wey"], role: "Housus Real Estate", photo: jason, phone: "011-54542768" },
];
