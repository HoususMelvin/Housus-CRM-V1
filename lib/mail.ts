import { readFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import type Mail from "nodemailer/lib/mailer";

export const DEFAULT_SMTP_PORT = 465;
export const DEFAULT_SMTP_USER = "support@housus.co";
export const DEFAULT_CAREERS_RECIPIENTS = [
  "Melvin@housus.co",
  "Christine@housus.co",
  "Joncheng@housus.co",
] as const;

export function formatWhatsAppHref(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("600")) {
    digits = `60${digits.slice(3)}`;
  } else if (digits.startsWith("0")) {
    digits = `60${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}`;
}

export function formatMalaysiaTimestamp(isoDate: string): string {
  return new Intl.DateTimeFormat("en-MY", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kuala_Lumpur",
  }).format(new Date(isoDate));
}

export async function loadHoususLogoAttachment(): Promise<Mail.Attachment[] | undefined> {
  const candidates = [
    path.join(process.cwd(), "public", "housus-logo-cream.png"),
    path.resolve(process.cwd(), "..", "public", "housus-logo-cream.png"),
  ];
  for (const logoPath of candidates) {
    try {
      const content = await readFile(logoPath);
      return [
        {
          filename: "housus-logo.png",
          content,
          cid: "housus-logo",
          contentDisposition: "inline" as const,
        },
      ];
    } catch {
      // Try next candidate path
    }
  }
  return undefined;
}

export function getEnquiryRecipients(agentEmail?: string): string[] {
  const raw = process.env.ENQUIRY_EMAIL_TO;
  if (raw) {
    const parsed = raw
      .split(",")
      .map((addr) => addr.trim())
      .filter(Boolean);
    if (parsed.length > 0) return parsed;
  }
  if (agentEmail) return [agentEmail];
  return [...DEFAULT_CAREERS_RECIPIENTS];
}

export class SmtpConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SmtpConfigError";
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) {
    throw new SmtpConfigError("SMTP_HOST is not configured.");
  }
  const parsedPort = Number.parseInt(process.env.SMTP_PORT || "", 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : DEFAULT_SMTP_PORT;
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE.toLowerCase() === "true"
      : port === 465;
  const user = (process.env.SMTP_USER || DEFAULT_SMTP_USER).trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = (process.env.SMTP_FROM || `Housus Real Estate <${user}>`).trim();

  if (!pass) {
    throw new SmtpConfigError("SMTP_PASS is not configured.");
  }

  return { host, port, secure, user, pass, from };
}

export function getCareersRecipients(): string[] {
  const raw = process.env.CAREERS_EMAIL_TO;
  if (!raw) return [...DEFAULT_CAREERS_RECIPIENTS];
  const parsed = raw
    .split(",")
    .map((addr) => addr.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : [...DEFAULT_CAREERS_RECIPIENTS];
}

export type SendMailInput = {
  to: string | string[];
  subject: string;
  text: string;
  html: string;
  replyTo?: string | { name: string; address: string };
  attachments?: Mail.Attachment[];
};

export async function sendMail({ to, subject, text, html, replyTo, attachments }: SendMailInput) {
  const config = getSmtpConfig();

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  return transporter.sendMail({
    from: config.from,
    to,
    subject: stripHeaderBreaks(subject),
    text,
    html,
    replyTo,
    attachments,
  });
}
