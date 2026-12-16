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
import { checkRateLimit, clip, getClientIp, isHoneypotTriggered } from "@/lib/rate-limit";

export const runtime = "nodejs";
export type { CareerApplication };

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(`careers:${getClientIp(req)}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid application submission payload." },
      { status: 400 },
    );
  }

  if (isHoneypotTriggered(data)) {
    return NextResponse.json({
      success: true,
      message: "Application submitted successfully.",
    });
  }

  const firstName = clip(data.firstName || data.name, 100);
  const lastName = clip(data.lastName, 100);
  const phone = clip(data.phone, 40);
  const email = stripHeaderBreaks(clip(data.email, 160));
  const country = clip(data.country || "Malaysia", 80);
  const state = clip(data.state || "Kuala Lumpur", 80);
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
    income: data.income ? clip(data.income, 100) : undefined,
    teamSize:
      data.teamSize !== undefined && data.teamSize !== null && String(data.teamSize).trim() !== ""
        ? clip(data.teamSize, 80)
        : undefined,
    country,
    state,
    optIn,
    createdAt: new Date().toISOString(),
    id: `app_${Date.now()}`,
  };

  let savedToDb = false;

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
        savedToDb = true;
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

  console.log("[Careers Application Received]:", { id: application.id, state: application.state });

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
    console.error(
      savedToDb ? "[Careers Application Email Error (saved in CRM)]:" : "[Careers Application Email Error]:",
      err,
    );
    if (!savedToDb) {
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
  }

  return NextResponse.json({
    success: true,
    message: "Application submitted successfully.",
    id: application.id,
  });
}
