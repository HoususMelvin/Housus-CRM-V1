import { renderHoususEmail } from "@/lib/emailTemplate";
import {
  formatMalaysiaTimestamp,
  formatWhatsAppHref,
  stripHeaderBreaks,
} from "@/lib/mail";

export type CareerApplication = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  income?: string;
  teamSize?: string;
  country: string;
  state: string;
  optIn: boolean;
  createdAt: string;
  id?: string;
};

function formatTeamDisplay(teamSize?: string): string {
  if (!teamSize) return "Not specified";
  const count = Number(teamSize);
  if (count === 0) return "0 (Solo agent)";
  if (count === 1) return "1 agent";
  return Number.isFinite(count) ? `${teamSize} agents` : teamSize;
}

export function formatCareersApplicationEmail(
  application: CareerApplication,
  options?: { logoSrc?: string },
) {
  const fullName = [application.firstName, application.lastName].filter(Boolean).join(" ");
  const firstName = application.firstName || fullName || "Applicant";
  const submittedMyt = formatMalaysiaTimestamp(application.createdAt);
  const teamDisplay = formatTeamDisplay(application.teamSize);
  const incomeDisplay = application.income || "Not specified";
  const locationDisplay = [application.state, application.country].filter(Boolean).join(", ");
  const whatsappHref = formatWhatsAppHref(application.phone);
  const telHref = `tel:${application.phone.replace(/[^\d+]/g, "")}`;
  const mailtoHref = `mailto:${encodeURIComponent(application.email)}`;
  const subject = `New Careers Application — ${stripHeaderBreaks(fullName)}`;

  const { text, html } = renderHoususEmail({
    documentTitle: subject,
    eyebrow: "Careers",
    heading: "New Agent Application",
    submittedLabel: `Submitted ${submittedMyt} MYT`,
    applicantEyebrow: "Applicant",
    applicantName: fullName,
    applicantSubtitle: locationDisplay,
    actions: [
      { label: `Message ${firstName} on WhatsApp`, href: whatsappHref, primary: true, external: true },
      { label: "Reply by Email", href: mailtoHref },
      { label: "Call", href: telHref },
    ],
    highlights: [
      { label: "Annual Commission", value: incomeDisplay },
      { label: "Current Team Size", value: teamDisplay },
    ],
    summaryLabel: "Application Summary",
    rows: [
      { label: "Applicant", value: fullName },
      { label: "Phone / WhatsApp", value: application.phone, href: telHref },
      { label: "Email", value: application.email, href: mailtoHref },
      { label: "Annual Commission", value: incomeDisplay },
      { label: "Team Size", value: teamDisplay },
      { label: "Country", value: application.country },
      { label: "State / Region", value: application.state },
      { label: "PDPA Consent", value: application.optIn ? "Agreed" : "No", badge: application.optIn },
      { label: "Submitted (MYT)", value: submittedMyt },
      { label: "Reference ID", value: application.id || "—", mono: true },
    ],
    footerNote: `Sent from housus.co/careers. Hit Reply to email ${firstName} directly.`,
    logoSrc: options?.logoSrc,
  });

  return { subject, text, html };
}
