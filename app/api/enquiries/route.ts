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
import {
  findProfileById,
  findPropertyIdBySlug,
  findRecentDuplicateRequest,
  insertPropertyRequest,
  isSupabaseConfigured,
  upsertClient,
  type WebsiteTransactionType,
} from "@/lib/supabase/website-api";
import { checkRateLimit, clip, getClientIp, isHoneypotTriggered } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(`enquiries:${getClientIp(req)}`, 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries sent. Please wait a few minutes or message us on WhatsApp." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid enquiry submission payload." },
      { status: 400 },
    );
  }

  if (isHoneypotTriggered(data)) {
    return NextResponse.json({
      success: true,
      message: "Enquiry submitted successfully.",
    });
  }

  const source = data.source === "property" ? "property" : "contact";
  const firstName = clip(data.firstName, 100);
  const lastName = clip(data.lastName, 100);
  const name = stripHeaderBreaks(clip(data.name || `${firstName} ${lastName}`, 160));
  const phone = stripHeaderBreaks(clip(data.phone, 40));
  const email = stripHeaderBreaks(clip(data.email, 160));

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

  const unitType = clip(data.unitType || data.unit, 80) || undefined;
  const budget = clip(data.budget, 80) || undefined;
  const size = clip(data.size, 80) || undefined;
  const visitorMessage = clip(data.message, 2000) || undefined;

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

  const rawTxType = clip(data.transactionType, 40).toLowerCase();
  const transactionType: WebsiteTransactionType =
    rawTxType === "rent" || rawTxType === "rental"
      ? "rental"
      : rawTxType === "sell" || rawTxType === "valuation"
        ? "sell"
        : rawTxType === "property_management" || rawTxType === "manage"
          ? "property_management"
          : rawTxType === "general"
            ? null
            : "buy";

  let effectiveAgentEmail = agentEmail;
  let savedToDb = false;

  if (isSupabaseConfigured()) {
    try {
      const [clientId, resolvedPropertyId] = await Promise.all([
        upsertClient({
          name: enquiry.name,
          phone: enquiry.phone,
          email: enquiry.email,
          source: source === "property" ? "website_property" : "website_contact",
        }),
        propertyId
          ? Promise.resolve(propertyId)
          : (matchedProperty?.slug || clip(data.propertySlug, 120))
            ? findPropertyIdBySlug(matchedProperty?.slug || clip(data.propertySlug, 120))
            : Promise.resolve(null),
      ]);

      // Guard against double-click / rapid duplicate submissions (2-minute window)
      if (clientId) {
        const recent = await findRecentDuplicateRequest({
          clientId,
          propertyId: resolvedPropertyId,
          transactionType,
          windowMinutes: 2,
        });
        if (recent) {
          return NextResponse.json({
            success: true,
            message: "Enquiry submitted successfully.",
            id: recent.id,
            deduplicated: true,
          });
        }
      }

      const saved = await insertPropertyRequest({
        ...(clientId ? { client_id: clientId } : {}),
        client_name: enquiry.name,
        client_email: enquiry.email ?? null,
        client_phone: enquiry.phone,
        property_id: resolvedPropertyId,
        transaction_type: transactionType,
        status: "pending_assignment",
        preferred_location: enquiry.area || enquiry.projectName || null,
        budget_range: enquiry.budget ?? null,
        square_ft: enquiry.size ?? null,
        message: crmMessageParts.length > 0 ? crmMessageParts.join(" | ") : null,
      });
      if (saved) {
        savedToDb = true;
        enquiry.id = saved.id;
        enquiry.createdAt = saved.created_at;

        // Sync email display & recipient with the actual CRM auto-assigned agent
        if (saved.assigned_agent_id) {
          const assignedProfile = await findProfileById(saved.assigned_agent_id);
          if (assignedProfile) {
            enquiry.agentName = assignedProfile.name;
            if (assignedProfile.email && !assignedProfile.email.toLowerCase().endsWith("@pending.housus.co")) {
              effectiveAgentEmail = assignedProfile.email;
            }
          }
        } else {
          enquiry.agentName = "Pending Assignment";
        }
      }
    } catch (err) {
      console.error("[Enquiry Supabase Error]:", err);
      return NextResponse.json(
        { error: "Unable to save your enquiry right now. Please try again or message us on WhatsApp." },
        { status: 502 },
      );
    }
  }

  console.log("[Website Enquiry Received]:", {
    id: enquiry.id,
    source: enquiry.source,
    projectName: enquiry.projectName,
  });

  const attachments = await loadHoususLogoAttachment();
  const { subject, text, html } = formatEnquiryEmail(enquiry, {
    logoSrc: attachments ? "cid:housus-logo" : undefined,
  });

  try {
    await sendMail({
      to: getEnquiryRecipients(effectiveAgentEmail),
      subject,
      text,
      html,
      replyTo: enquiry.email ? { name: enquiry.name, address: enquiry.email } : undefined,
      attachments,
    });
  } catch (err) {
    console.error(savedToDb ? "[Enquiry Email Error (lead saved in CRM)]:" : "[Enquiry Email Error]:", err);
    if (!savedToDb) {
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
  }

  return NextResponse.json({
    success: true,
    message: "Enquiry submitted successfully.",
    id: enquiry.id,
  });
}
