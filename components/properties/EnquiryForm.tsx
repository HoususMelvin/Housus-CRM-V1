"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { MessageCircle, CheckCircle2, ChevronDown } from "lucide-react";
import type { PropertyDetails } from "@/data/propertyDetails";
import { AGENCY, cn, whatsappLink } from "@/lib/utils";
import { Button } from "@/components/ui/SiteButton";

const SIZES = ["Any", "Under 1,000 sq ft", "1,000 – 1,500 sq ft", "1,500 – 2,500 sq ft", "Above 2,500 sq ft"];
const BUDGETS = ["Any", "Under RM 1M", "RM 1M – 2M", "RM 2M – 4M", "Above RM 4M"];
const COUNTRY_CODES = [
  { code: "+60", label: "MY (+60)" },
  { code: "+65", label: "SG (+65)" },
  { code: "+86", label: "CN (+86)" },
  { code: "+852", label: "HK (+852)" },
  { code: "+62", label: "ID (+62)" },
  { code: "+44", label: "UK (+44)" },
  { code: "+61", label: "AU (+61)" },
  { code: "+1", label: "US (+1)" },
  { code: "+971", label: "AE (+971)" },
  { code: "+886", label: "TW (+886)" },
  { code: "+81", label: "JP (+81)" },
  { code: "+82", label: "KR (+82)" },
  { code: "+91", label: "IN (+91)" },
];

/*
  Enquiry form (wireframe 05) with the submitted state (wireframe "form submitted").
  Submits the lead to /api/enquiries (Supabase CRM + email notification) and offers
  a pre-filled WhatsApp follow-up link to the assigned agent.
*/
export function EnquiryForm({
  projectName,
  details,
  propertyId,
  assignedAgent,
}: {
  projectName: string;
  details: PropertyDetails;
  propertyId?: string | null;
  assignedAgent?: { name: string; ren?: string; photo?: StaticImageData | string; phone?: string };
}) {
  const [intent, setIntent] = useState<"price" | "viewing">("viewing");
  const [sent, setSent] = useState<{ first: string; phone: string; link: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [unit, setUnit] = useState("Any");
  const [size, setSize] = useState(SIZES[0]);
  const [budget, setBudget] = useState(BUDGETS[0]);
  const [countryCode, setCountryCode] = useState("+60");
  const agent = {
    ...details.agent,
    ...(assignedAgent ?? {}),
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const firstName = String(f.get("firstName") ?? "").trim();
    const lastName = String(f.get("lastName") ?? "").trim();
    const name = `${firstName} ${lastName}`.trim();
    const code = String(f.get("countryCode") ?? "+60");
    const phone = `${code} ${String(f.get("phone") ?? "").trim()}`;
    const email = String(f.get("email") ?? "").trim();
    const selectedUnit = String(f.get("unit") ?? "Any");
    const selectedSize = String(f.get("size") ?? SIZES[0]);
    const selectedBudget = String(f.get("budget") ?? BUDGETS[0]);

    const lines = [
      `Hi Housus, ${intent === "viewing" ? "I'd like to book a viewing" : "please send me the price list"} for ${projectName}.`,
      `Name: ${name}`,
      `WhatsApp: ${phone}`,
      email ? `Email: ${email}` : "",
      `Unit type: ${selectedUnit} · Size: ${selectedSize} · Budget: ${selectedBudget}`,
    ].filter(Boolean);
    const link = whatsappLink(lines.join("\n"), agent.phone);

    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "property",
          firstName,
          lastName,
          name,
          phone,
          email,
          projectName,
          intent,
          unitType: selectedUnit,
          budget: selectedBudget,
          size: selectedSize,
          agentName: agent.name,
          propertyId: propertyId ?? null,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setErrorMsg(errData?.error || "Unable to submit your enquiry. Please try again or use WhatsApp.");
        return;
      }
      setSent({ first: firstName || name || "there", phone, link });
    } catch {
      setErrorMsg("Network error while submitting. Please check your connection or use WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  const label = "field-label";

  return (
    <div id="enquire" className="scroll-mt-28">
      <div className="rounded-lg border border-ink/80 bg-surface p-5 shadow-sm">
        {sent ? (
          <div>
            <CheckCircle2 className="h-9 w-9 text-emerald-600" aria-hidden />
            <h2 className="mt-3 text-2xl font-medium">Thank you, {sent.first}</h2>
            <p className="mt-2 text-[15px] text-muted">
              Your request for the {projectName} {intent === "viewing" ? "viewing" : "price list"} has been sent. You can also message us directly on WhatsApp from {sent.phone}.
            </p>
            <p className="mt-2 text-[15px] text-muted">
              {agent.name} will reply within {agent.replyMins} minutes, {agent.hours}.
            </p>
            <div className="mt-5 grid gap-2">
              <Button href={sent.link} external>
                <MessageCircle className="h-4 w-4" aria-hidden /> Open WhatsApp now
              </Button>
              <Button type="button" variant="secondary" onClick={() => { setIntent("viewing"); setSent(null); }}>
                Book a viewing slot
              </Button>
              <a href="#overview" onClick={() => setSent(null)} className="py-2 text-center text-sm text-muted underline underline-offset-4">
                Back to {projectName} details
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <h2 className="text-[22px] font-medium leading-snug">
              {intent === "viewing" ? `Book a viewing of ${projectName}` : `Get the ${projectName} price list`}
            </h2>

            {/* Two-option switch. The radio circles are hidden; the chosen option is the dark half. The border sits on the
                outer box and the dark half sits inside it, so the edges always line up. */}
            <div role="radiogroup" className="mt-3.5 grid grid-cols-2 gap-1 rounded-md border border-ink/20 bg-surface p-1 font-display text-xs">
              {(
                [
                  ["viewing", "Book a viewing"],
                  ["price", "Get price list"],
                ] as const
              ).map(([v, t]) => (
                <label
                  key={v}
                  className={cn(
                    "flex h-8 cursor-pointer items-center justify-center rounded-[4px] font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                    intent === v ? "bg-ink text-white" : "text-ink/70 hover:bg-paper hover:text-ink",
                  )}
                >
                  <input type="radio" name="intent" value={v} checked={intent === v} onChange={() => setIntent(v)} className="sr-only" />
                  {t}
                </label>
              ))}
            </div>

            <div className="mt-3.5 grid gap-3">
              <div className="grid grid-cols-2 gap-2.5">
                <label>
                  <span className={label}>First name</span>
                  <input name="firstName" required autoComplete="given-name" placeholder="First name" className="field-sm" />
                </label>
                <label>
                  <span className={label}>Last name</span>
                  <input name="lastName" required autoComplete="family-name" placeholder="Last name" className="field-sm" />
                </label>
              </div>

              <label>
                <span className={label}>Email</span>
                <input name="email" type="email" required autoComplete="email" placeholder="you@email.com" className="field-sm" />
              </label>

              <label>
                <span className={label}>WhatsApp number</span>
                <span className="flex gap-2">
                  <span className="relative block w-28 shrink-0">
                    <select
                      name="countryCode"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="field-sm field-select text-transparent"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code} className="text-ink">
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[15px] text-ink" aria-hidden>
                      {countryCode}
                    </span>
                    <ChevronDown className="field-chevron" aria-hidden />
                  </span>
                  <input name="phone" required inputMode="tel" autoComplete="tel-national" pattern="[0-9 \-]{7,14}" placeholder="12 345 6789" className="field-sm flex-1" />
                </span>
              </label>

              <div className="grid grid-cols-3 gap-2.5">
                <label>
                  <span className={label}>Unit Type</span>
                  <span className="relative block">
                    <select
                      name="unit"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className={cn("field-sm field-select", unit === "Any" && "field-empty")}
                    >
                      <option className="text-muted">Any</option>
                      {details.floorPlans.map((p) => (
                        <option key={p.type} value={p.type} className="text-ink">
                          {p.type} · {p.layoutLabel ?? (p.bedrooms === 0 ? "Studio" : `${p.bedrooms} bed`)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="field-chevron" aria-hidden />
                  </span>
                </label>
                <label>
                  <span className={label}>Budget</span>
                  <span className="relative block">
                    <select
                      name="budget"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className={cn("field-sm field-select", budget === BUDGETS[0] && "field-empty")}
                    >
                      {BUDGETS.map((s) => (
                        <option key={s} value={s} className={s === BUDGETS[0] ? "text-muted" : "text-ink"}>{s}</option>
                      ))}
                    </select>
                    <ChevronDown className="field-chevron" aria-hidden />
                  </span>
                </label>
                <label>
                  <span className={label}>Size</span>
                  <span className="relative block">
                    <select
                      name="size"
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      className={cn("field-sm field-select", size === SIZES[0] && "field-empty")}
                    >
                      {SIZES.map((s) => (
                        <option key={s} value={s} className={s === SIZES[0] ? "text-muted" : "text-ink"}>{s}</option>
                      ))}
                    </select>
                    <ChevronDown className="field-chevron" aria-hidden />
                  </span>
                </label>
              </div>

              <label className="flex items-center gap-2 pt-0.5 text-xs text-muted">
                <input type="checkbox" required className="h-3.5 w-3.5 shrink-0 accent-accent" />
                <span>
                  I agree to be contacted by Housus (
                  <a href="/privacy" className="underline underline-offset-2 hover:text-ink">
                    PDPA
                  </a>
                  )
                </span>
              </label>

              {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

              <Button type="submit" disabled={submitting} className="h-10">
                {submitting
                  ? "Sending…"
                  : intent === "price"
                    ? "Send me the price list"
                    : "Request a viewing"}
              </Button>

              <div className="flex items-center gap-3 text-xs text-muted" aria-hidden>
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
              </div>
              <a href={agent.phone ? `tel:${agent.phone.replace(/\D/g, "")}` : AGENCY.phoneHref} className="text-center text-sm underline underline-offset-4 hover:text-accent">
                Call {agent.phone ?? AGENCY.phoneDisplay}
              </a>
            </div>

            <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full">
                <Image src={agent.photo} alt={agent.name} fill sizes="128px" quality={95} className="object-cover object-top" />
              </div>
              <div className="text-sm">
                <p className="font-medium text-ink">{agent.name}</p>
                <p className="text-muted">
                  Replies within {agent.replyMins} min · {agent.hours}
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-muted">
        {AGENCY.name} · Agency registration {AGENCY.registration}
      </p>
    </div>
  );
}

/** Mobile-only bar pinned to the bottom of the screen (wireframe 04). */
export function MobileEnquiryBar({ projectName, agentPhone, agentName }: { projectName: string; agentPhone?: string; agentName?: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-line bg-surface p-3 lg:hidden">
      <Button
        href={whatsappLink(
          agentPhone
            ? `Hi${agentName ? ` ${agentName.split(" ")[0]}` : ""}, I'm interested in ${projectName}.`
            : `Hi Housus, I'm interested in ${projectName}.`,
          agentPhone,
        )}
        external
        variant="secondary"
        className="h-12"
      >
        <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
      </Button>
      <Button href="#enquire" className="h-12">
        Book a viewing
      </Button>
    </div>
  );
}
