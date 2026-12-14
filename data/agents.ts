import type { StaticImageData } from "next/image";

import melvin from "@assets/melvin-teh.png";
import christine from "@assets/christine-cheng.jpg";
import jonathan from "@assets/jonathan-cheng.jpg";
import daryl from "@assets/agents/daryl-toh.jpg";
import rachael from "@assets/agents/rachael-koh.jpg";
import zarina from "@assets/agents/zarina-suleymanova.jpg";
import sheena from "@assets/agents/sheena-monterio.jpg";
import eeVonne from "@assets/agents/ee-vonne-lim.jpg";
import isaac from "@assets/agents/isaac-lee.jpg";
import daphne from "@assets/agents/daphne.jpg";

export const MASTER_AGENT_CONTACTS: Record<string, string[]> = {
  "Daphne Poh Cing-Vern": ["012-2196448"],
  "Mani Mala A/P Ponnampalam": ["012-5153982", "016-2025725"],
  "Tan Chee Yun": ["013-3487468"],
  "Daryl Toh Chen Chien": ["019-3179883"],
  "Zarina Suleymanova": ["019-2223915"],
  "Ng Jo-Lyn": ["012-6135927"],
  "Ng Li Zhung": ["012-3557948"],
  "Jason Yap Jia Wey": ["011-54542768"],
  "Lee Gy Zhe": ["017-6109727"],
  "Michelle Lim": ["019-2353696"],
  "Sheena Madonna": ["012-6968441"],
  "Rachael Koh": ["018-6605338"],
  "Ee Vonne Lim": ["012-3230551"],
  "Edmund": ["016-6645297"],
  "Kathleen Choong": ["012-2248823"],
  "Joshua": ["018-9123350"],
  "Alexender Cheng": ["012-2448823"],
  "Joseph Oon": ["011-24274236"],
  "Rhyss": ["019-3155677"],
  "Jonathan Cheng": ["012-6728823"],
  "Melvin Teh": ["011-27386188"],
  "Christine Cheng": ["017-6269399"],
};

export function getAgentPhones(name: string): string[] {
  return MASTER_AGENT_CONTACTS[name] ?? [];
}

export type Agent = {
  name: string;
  role: string;
  photo: StaticImageData;
  phone?: string;
  email?: string;
  ren?: string; // real REN licence number; agents without one show the placeholder
  photoBg?: string; // background colour to match studio backdrop on aspect-[4/3] cards
};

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
    role: "Co-Founder | Director of Business Development",
    photo: jonathan,
    phone: "012-6728823",
    email: "Joncheng@housus.co",
  },
  // Passport photos from src/assets/Agent_s Info (main folder, 2 Dec).
  { name: "Daryl Toh", role: "Housus Real Estate", photo: daryl, phone: "019-3179883", photoBg: "#FAFAFA" },
  { name: "Rachael Koh", role: "Housus Real Estate", photo: rachael, phone: "018-6605338" },
  { name: "Zarina Suleymanova", role: "Housus Real Estate", photo: zarina, phone: "019-2223915" },
  { name: "Sheena Madonna Monterio", role: "Housus Real Estate", photo: sheena, phone: "012-6968441" },
  { name: "Ee Vonne Lim", role: "Housus Real Estate", photo: eeVonne, phone: "012-3230551" },
  { name: "Isaac Lee", role: "Housus Real Estate", photo: isaac, phone: "017-6109727" }, // folder name "LEE GY ZHE"
  { name: "Daphne Poh Cing-Vern", role: "Housus Real Estate", photo: daphne, phone: "012-2196448" },
];
