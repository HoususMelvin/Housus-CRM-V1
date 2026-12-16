"use client";

import { useEffect, useState } from "react";
import { properties as staticProperties, type Property } from "@/data/properties";
import { Button } from "@/components/ui/SiteButton";
import { G3Clip } from "@/components/ui/G3";
import { Reveal } from "@/components/ui/Reveal";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import Image from "next/image";
import { ChevronDown, MapPin, MessageCircle, Phone } from "lucide-react";
import { AGENCY, whatsappLink } from "@/lib/utils";
import logoV2Cream from "@/assets/logo-v2-cream.svg";

type EnquiryType = "" | "buy" | "sell" | "rent" | "manage" | "general";

const TOPIC_OPTIONS: { value: Exclude<EnquiryType, "">; label: string }[] = [
  { value: "buy", label: "Buying" },
  { value: "sell", label: "Selling / Free Valuation" },
  { value: "rent", label: "Renting" },
  { value: "manage", label: "Property Management" },
  { value: "general", label: "General Enquiry" },
];

// Shared enquiry form (card style from the Veyora reference, Aariz 4 Dec), used by the homepage/About contact section and the /contact page.
function ContactForm({
  className = "",
  properties = staticProperties,
}: {
  className?: string;
  properties?: Property[];
}) {
  const [enquiryType, setEnquiryType] = useState<EnquiryType>("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("enquiry");
    if (param === "valuation" || param === "sell") setEnquiryType("sell");
    else if (param === "manage") setEnquiryType("manage");
    else if (param === "buy") setEnquiryType("buy");
    else if (param === "rent") setEnquiryType("rent");
    else if (param === "general") setEnquiryType("general");

    const onSelect = (e: Event) => {
      const detail = (e as CustomEvent<EnquiryType>).detail;
      if (detail === "buy" || detail === "sell" || detail === "rent" || detail === "manage" || detail === "general") {
        setEnquiryType(detail);
      }
    };
    window.addEventListener("housus:contact-enquiry", onSelect);
    return () => window.removeEventListener("housus:contact-enquiry", onSelect);
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setErrorMsg("");
    setSent(false);
    setSubmitting(true);

    const propertyLocation = String(f.get("propertyLocation") ?? "").trim();
    const selectedDevelopment = String(f.get("development") ?? "").trim();
    const development =
      enquiryType === "buy" || enquiryType === "rent"
        ? selectedDevelopment || (enquiryType === "rent" ? "Renting" : "Buying")
        : enquiryType === "sell"
          ? propertyLocation
            ? `Free Valuation: ${propertyLocation}`
            : "Free Valuation"
          : enquiryType === "manage"
            ? propertyLocation
              ? `Property Management: ${propertyLocation}`
              : "Property Management"
            : "General Enquiry";

    const matchedProperty =
      (enquiryType === "buy" || enquiryType === "rent") && selectedDevelopment
        ? properties.find((p) => p.name.toLowerCase() === selectedDevelopment.toLowerCase())
        : undefined;

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "contact",
          name: String(f.get("name") ?? "").trim(),
          phone: String(f.get("phone") ?? "").trim(),
          email: String(f.get("email") ?? "").trim(),
          development,
          transactionType: enquiryType,
          propertySlug: matchedProperty?.slug ?? undefined,
          area: enquiryType === "sell" || enquiryType === "manage" ? propertyLocation : undefined,
          message: String(f.get("message") ?? "").trim(),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setErrorMsg(errData?.error || "Unable to send your enquiry. Please try again or use WhatsApp.");
        return;
      }
      form.reset();
      setSent(true);
    } catch {
      setErrorMsg("Network error while sending. Please check your connection or use WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <G3Clip radius={22} fallbackClassName="rounded-2xl" className={className}>
      <form
        className="grid gap-4 bg-surface p-6 text-left text-ink sm:grid-cols-2 lg:p-8"
        onSubmit={handleSubmit}
      >
      {/* The original Housus questions (Aariz, 4 Dec), inside the Veyora-style card. */}
      <input className="field" name="name" placeholder="Full name *" required />
      <input className="field" name="phone" placeholder="Phone number *" required />
      <input className="field sm:col-span-2" name="email" type="email" placeholder="Email" />
      <span className="relative block sm:col-span-2">
        <select
          className={`field field-select ${enquiryType === "" ? "field-empty" : ""}`}
          name="topic"
          value={enquiryType}
          onChange={(e) => setEnquiryType(e.target.value as EnquiryType)}
          aria-label="Select a topic"
        >
          <option value="">Select a Topic</option>
          {TOPIC_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="field-chevron" aria-hidden />
      </span>
      {(enquiryType === "buy" || enquiryType === "rent") && (
        <span className="relative block sm:col-span-2">
          <select className="field field-select" name="development" defaultValue="">
            <option value="">Which property are you interested in?</option>
            {properties.map((p) => (
              <option key={p.slug}>{p.name}</option>
            ))}
            <option>Not sure yet</option>
          </select>
          <ChevronDown className="field-chevron" aria-hidden />
        </span>
      )}
      {(enquiryType === "sell" || enquiryType === "manage") && (
        <input
          className="field sm:col-span-2"
          name="propertyLocation"
          placeholder={
            enquiryType === "sell"
              ? "Property name or area for valuation (e.g. Mont Kiara, Bangsar)"
              : "Property name or area (e.g. KLCC, Damansara Heights)"
          }
        />
      )}
      <textarea
        className="field h-28 py-2 sm:col-span-2"
        name="message"
        placeholder={
          enquiryType === "sell"
            ? "Property type, approximate size, or preferred time to speak (optional)"
            : "Message (optional)"
        }
      />
      <Button type="submit" disabled={submitting} className="sm:col-span-2">
        {submitting ? "Sending…" : "Send enquiry"}
      </Button>
      {errorMsg && <p className="text-sm text-red-700 sm:col-span-2">{errorMsg}</p>}
      {sent && (
        <p className="text-sm text-emerald-700 sm:col-span-2">
          Thank you — we&apos;ve received your enquiry and an agent will reply within one working day.
        </p>
      )}
    </form>
    </G3Clip>
  );
}

// Homepage and About contact section: the original version (Aariz, 4 Dec: put back the very original one).
export function ContactSection({ properties = staticProperties }: { properties?: Property[] }) {
  // White background, fills the screen under the navbar; /#contact lands right under the navbar (Aariz, 4 Dec).
  return (
    <section
      id="contact"
      className="relative flex min-h-[calc(100svh-64px)] scroll-mt-16 items-center overflow-hidden border-t border-line bg-surface py-20 text-ink lg:min-h-[calc(100svh-68px)] lg:scroll-mt-[68px]"
    >
      <div className="container-site relative grid w-full items-center gap-12 lg:grid-cols-2 2xl:gap-20">
        <Reveal>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Contact</p>
          <h2 className="mt-3 text-4xl lg:text-[56px] lg:leading-[1.05] 2xl:text-[64px]">Speak to an agent</h2>
          <p className="mt-5 max-w-md text-lg text-muted 2xl:max-w-xl">
            Send your details and we reply within one working day, or message us now on WhatsApp.
          </p>
          <WhatsAppButton className="mt-8 rounded-full" />
        </Reveal>
        <Reveal delay={0.15}>
          <ContactForm className="border border-line shadow-xl" properties={properties} />
        </Reveal>
      </div>
    </section>
  );
}

// /contact page layout from the Veyora reference (Aariz, 4 Dec): heading row, then the Housus logo on the left and the form on the right,
// then one card per way to reach Housus. The homepage and About keep ContactSection above.
export function ContactPageBody({ properties = staticProperties }: { properties?: Property[] }) {
  const cards = [
    { icon: Phone, label: "Call us", value: AGENCY.phoneDisplay, href: AGENCY.phoneHref, external: false },
    { icon: MessageCircle, label: "WhatsApp", value: "Message an agent", href: whatsappLink("Hi Housus, I'd like to know more."), external: true },
    { icon: MapPin, label: "Visit our office", value: AGENCY.address, href: "", external: false },
  ];

  return (
    <section className="bg-paper pb-20 pt-28 lg:pb-28 lg:pt-36">
      <div className="container-site">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">Contact us</p>
            <h1 className="mt-3 text-5xl leading-[1.05] lg:text-[80px] 2xl:text-[92px]">Get in touch</h1>
          </div>
          <p className="max-w-md text-lg text-muted lg:text-right 2xl:max-w-lg">
            Whether you&apos;re buying, selling, renting or simply exploring, we&apos;re here to help.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:mt-16 lg:grid-cols-2">
          <G3Clip radius={22} fallbackClassName="rounded-2xl" className="relative min-h-[320px] overflow-hidden bg-[#2E0F10] lg:min-h-0">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/40" />
            <Image src={logoV2Cream} alt="Housus Real Estate" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain p-10" />
          </G3Clip>

          <ContactForm properties={properties} />
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ icon: Icon, label, value, href, external }) => {
            const body = (
              <>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-6 text-sm text-muted">{label}</p>
                <p className="mt-1 text-lg">{value}</p>
              </>
            );
            return href ? (
              <G3Clip key={label} radius={20} fallbackClassName="rounded-2xl" className="bg-surface transition-shadow hover:shadow-md">
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="block p-6"
                >
                  {body}
                </a>
              </G3Clip>
            ) : (
              <G3Clip key={label} radius={20} fallbackClassName="rounded-2xl" className="bg-surface p-6">
                {body}
              </G3Clip>
            );
          })}
        </div>
      </div>
    </section>
  );
}
