import { NextResponse, type NextRequest } from "next/server";
import {
  formatCareersApplicationEmail,
  type CareerApplication,
} from "@/lib/careersEmail";
import {
  SmtpConfigError,
  getCareersRecipients,
  loadHoususLogoAttachment,
  sendMail,
  stripHeaderBreaks,
} from "@/lib/mail";
import { insertCareerApplication, isSupabaseConfigured } from "@/lib/supabase/website-api";

export const runtime = "nodejs";
export type { CareerApplication };

// In-memory store for development/preview
const submissions: CareerApplication[] = [];

export async function POST(req: NextRequest) {
  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid application submission payload." },
      { status: 400 },
    );
  }

  const firstName = String(data.firstName || data.name || "").trim();
  const lastName = String(data.lastName || "").trim();
  const phone = String(data.phone || "").trim();
  const email = stripHeaderBreaks(String(data.email || ""));
  const country = String(data.country || "Malaysia").trim();
  const state = String(data.state || "Kuala Lumpur").trim();
  const optIn = Boolean(data.optIn);

  if (!firstName || !phone || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Missing or invalid required contact fields (first name, phone, email)." },
      { status: 400 },
    );
  }

  const application: CareerApplication = {
    firstName,
    lastName,
    phone,
    email,
    income: data.income ? String(data.income).trim() : undefined,
    teamSize:
      data.teamSize !== undefined && data.teamSize !== null && String(data.teamSize).trim() !== ""
        ? String(data.teamSize).trim()
        : undefined,
    country,
    state,
    optIn,
    createdAt: new Date().toISOString(),
    id: `app_${Date.now()}`,
  };

  if (isSupabaseConfigured()) {
    try {
      const saved = await insertCareerApplication({
        first_name: application.firstName,
        last_name: application.lastName,
        phone: application.phone,
        email: application.email,
        income: application.income ?? null,
        team_size: application.teamSize ?? null,
        country: application.country,
        state: application.state,
        opt_in: application.optIn,
        status: "new",
      });
      if (saved) {
        application.id = saved.id;
        application.createdAt = saved.created_at;
      }
    } catch (err) {
      console.error("[Careers Application Supabase Error]:", err);
      return NextResponse.json(
        { error: "Unable to save your application right now. Please try again shortly." },
        { status: 502 },
      );
    }
  }

  submissions.push(application);
  console.log("[Careers Application Received]:", application);

  const fullName = stripHeaderBreaks([firstName, lastName].filter(Boolean).join(" "));
  const attachments = await loadHoususLogoAttachment();
  const { subject, text, html } = formatCareersApplicationEmail(application, {
    logoSrc: attachments ? "cid:housus-logo" : undefined,
  });

  try {
    await sendMail({
      to: getCareersRecipients(),
      subject,
      text,
      html,
      replyTo: { name: fullName, address: email },
      attachments,
    });
  } catch (err) {
    console.error("[Careers Application Email Error]:", err);
    if (err instanceof SmtpConfigError) {
      return NextResponse.json(
        { error: "Email delivery is not configured yet. Please contact us on WhatsApp." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Unable to send your application right now. Please try again shortly." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    success: true,
    message: "Application submitted successfully.",
    id: application.id,
  });
}

export async function GET() {
  return NextResponse.json({
    count: submissions.length,
    applications: submissions,
  });
}
