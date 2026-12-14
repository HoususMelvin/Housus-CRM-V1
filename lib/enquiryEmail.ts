import { renderHoususEmail, type EmailAction, type EmailRow } from "@/lib/emailTemplate";
import {
  formatMalaysiaTimestamp,
  formatWhatsAppHref,
  stripHeaderBreaks,
} from "@/lib/mail";

export type PropertyEnquiry = {
  source: "property" | "contact";
  name: string;
  phone: string;
  email?: string;
  projectName?: string;
  area?: string;
  intent?: "viewing" | "price" | "general";
  unitType?: string;
  budget?: string;
  size?: string;
  message?: string;
  agentName?: string;
  createdAt: string;
  id?: string;
};

export function formatEnquiryEmail(
  enquiry: PropertyEnquiry,
  options?: { logoSrc?: string },
) {
  const firstName = enquiry.name.split(/\s+/)[0] || enquiry.name || "Client";
  const submittedMyt = formatMalaysiaTimestamp(enquiry.createdAt);
  const whatsappHref = formatWhatsAppHref(enquiry.phone);
  const telHref = `tel:${enquiry.phone.replace(/[^\d+]/g, "")}`;
  const mailtoHref = enquiry.email ? `mailto:${encodeURIComponent(enquiry.email)}` : undefined;

  const isProperty = enquiry.source === "property" && enquiry.projectName;
  const intentLabel =
    enquiry.intent === "price"
      ? "Get price list"
      : enquiry.intent === "viewing"
        ? "Book a viewing"
        : "General enquiry";

  const heading = isProperty ? `Enquiry: ${enquiry.projectName}` : "New Website Enquiry";
  const subject = stripHeaderBreaks(
    isProperty
      ? `${intentLabel} — ${enquiry.projectName} (${enquiry.name})`
      : `Website Enquiry — ${enquiry.name}${enquiry.projectName ? ` (${enquiry.projectName})` : ""}`,
  );

  const actions: EmailAction[] = [
    { label: `Message ${firstName} on WhatsApp`, href: whatsappHref, primary: true, external: true },
    ...(mailtoHref ? [{ label: "Reply by Email", href: mailtoHref }] : []),
    { label: "Call", href: telHref },
  ];

  const rows: EmailRow[] = [
    { label: "Client", value: enquiry.name },
    { label: "Phone / WhatsApp", value: enquiry.phone, href: telHref },
    ...(enquiry.email ? [{ label: "Email", value: enquiry.email, href: mailtoHref }] : []),
    ...(enquiry.projectName ? [{ label: "Development", value: enquiry.projectName }] : []),
    ...(enquiry.area ? [{ label: "Area", value: enquiry.area }] : []),
    ...(isProperty ? [{ label: "Request Type", value: intentLabel }] : []),
    ...(enquiry.unitType ? [{ label: "Unit Type", value: enquiry.unitType }] : []),
    ...(enquiry.budget ? [{ label: "Budget", value: enquiry.budget }] : []),
    ...(enquiry.size ? [{ label: "Size", value: enquiry.size }] : []),
    ...(enquiry.message ? [{ label: "Message", value: enquiry.message }] : []),
    ...(enquiry.agentName ? [{ label: "Assigned Agent", value: enquiry.agentName }] : []),
    { label: "Submitted (MYT)", value: submittedMyt },
    { label: "Reference ID", value: enquiry.id || "—", mono: true },
  ];

  const subtitleParts = [enquiry.projectName || "General enquiry", enquiry.area].filter(Boolean);

  const { text, html } = renderHoususEmail({
    documentTitle: subject,
    eyebrow: isProperty ? "Property Enquiry" : "Contact Form",
    heading,
    submittedLabel: `Submitted ${submittedMyt} MYT`,
    applicantEyebrow: "Lead",
    applicantName: enquiry.name,
    applicantSubtitle: subtitleParts.join(" · "),
    actions,
    highlights: isProperty
      ? [
          { label: "Request", value: intentLabel },
          { label: "Budget", value: enquiry.budget || "Any" },
        ]
      : undefined,
    summaryLabel: "Enquiry Details",
    rows,
    footerNote: mailtoHref
      ? `Sent from housus.co. Hit Reply to email ${firstName} directly.`
      : `Sent from housus.co.`,
    logoSrc: options?.logoSrc,
  });

  return { subject, text, html };
}
