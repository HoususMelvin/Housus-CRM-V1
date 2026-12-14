import { NextResponse, type NextRequest } from "next/server";
import { properties } from "@/data/properties";
import { getPropertyDetails } from "@/data/propertyDetails";
import { formatEnquiryEmail, type PropertyEnquiry } from "@/lib/enquiryEmail";
import {
  SmtpConfigError,
  getEnquiryRecipients,
  loadHoususLogoAttachment,
  sendMail,
  stripHeaderBreaks,
} from "@/lib/mail";
import { insertPropertyRequest, isSupabaseConfigured } from "@/lib/supabase/website-api";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid enquiry submission payload." },
      { status: 400 },
    );
  }

  const source = data.source === "property" ? "property" : "contact";
  const firstName = String(data.firstName || "").trim();
  const lastName = String(data.lastName || "").trim();
  const name = stripHeaderBreaks(String(data.name || `${firstName} ${lastName}`).trim());
  const phone = stripHeaderBreaks(String(data.phone || "").trim());
  const email = stripHeaderBreaks(String(data.email || "").trim());

  if (!name || !phone) {
    return NextResponse.json(
      { error: "Please enter your name and phone number." },
      { status: 400 },
    );
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const rawProject = String(data.projectName || data.development || "").trim();
  const projectName = rawProject && rawProject !== "Not sure yet" ? rawProject : undefined;
  const matchedIndex = projectName
    ? properties.findIndex((p) => p.name.toLowerCase() === projectName.toLowerCase())
    : -1;
  const matchedProperty = matchedIndex >= 0 ? properties[matchedIndex] : undefined;
  const matchedDetails = matchedProperty ? getPropertyDetails(matchedProperty, matchedIndex) : undefined;

  const area = matchedProperty?.area || (String(data.area || "").trim() || undefined);
  const agentName = matchedDetails?.agent.name || (String(data.agentName || "").trim() || undefined);
  const agentEmail = matchedDetails?.agent.email || undefined;
  const rawPropertyId = typeof data.propertyId === "string" ? data.propertyId.trim() : "";
  const propertyId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawPropertyId)
    ? rawPropertyId
    : null;

  const rawIntent = String(data.intent || "").trim();
  const intent: PropertyEnquiry["intent"] =
    rawIntent === "price" ? "price" : rawIntent === "viewing" ? "viewing" : "general";

  const unitType = String(data.unitType || data.unit || "").trim() || undefined;
  const budget = String(data.budget || "").trim() || undefined;
  const size = String(data.size || "").trim() || undefined;
  const visitorMessage = String(data.message || "").trim() || undefined;

  const enquiry: PropertyEnquiry = {
    source,
    name,
    phone,
    email: email || undefined,
    projectName,
    area,
    intent,
    unitType: unitType && unitType !== "Any" ? unitType : undefined,
    budget: budget && budget !== "Any" ? budget : undefined,
    size: size && size !== "Any" ? size : undefined,
    message: visitorMessage,
    agentName,
    createdAt: new Date().toISOString(),
    id: `enq_${Date.now()}`,
  };

  const crmMessageParts = [
    projectName ? `Project: ${projectName}` : null,
    source === "property" ? `Intent: ${intent === "price" ? "Price list" : "Book a viewing"}` : null,
    enquiry.unitType ? `Unit type: ${enquiry.unitType}` : null,
    agentName ? `Website agent: ${agentName}` : null,
    visitorMessage ? visitorMessage : null,
  ].filter(Boolean);

  if (isSupabaseConfigured()) {
    try {
      const saved = await insertPropertyRequest({
        client_name: enquiry.name,
        client_email: enquiry.email ?? null,
        client_phone: enquiry.phone,
        property_id: propertyId,
        transaction_type: "buy",
        status: "pending_assignment",
        preferred_location: enquiry.area || enquiry.projectName || null,
        budget_range: enquiry.budget ?? null,
        square_ft: enquiry.size ?? null,
        message: crmMessageParts.length > 0 ? crmMessageParts.join(" | ") : null,
      });
      if (saved) {
        enquiry.id = saved.id;
        enquiry.createdAt = saved.created_at;
      }
    } catch (err) {
      console.error("[Enquiry Supabase Error]:", err);
      return NextResponse.json(
        { error: "Unable to save your enquiry right now. Please try again or message us on WhatsApp." },
        { status: 502 },
      );
    }
  }

  console.log("[Website Enquiry Received]:", enquiry);

  const attachments = await loadHoususLogoAttachment();
  const { subject, text, html } = formatEnquiryEmail(enquiry, {
    logoSrc: attachments ? "cid:housus-logo" : undefined,
  });

  try {
    await sendMail({
      to: getEnquiryRecipients(agentEmail),
      subject,
      text,
      html,
      replyTo: enquiry.email ? { name: enquiry.name, address: enquiry.email } : undefined,
      attachments,
    });
  } catch (err) {
    console.error("[Enquiry Email Error]:", err);
    if (err instanceof SmtpConfigError) {
      return NextResponse.json(
        { error: "Email delivery is not configured yet. Please message us on WhatsApp." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Unable to send your enquiry right now. Please try again or message us on WhatsApp." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    success: true,
    message: "Enquiry submitted successfully.",
    id: enquiry.id,
  });
}
