import type { Metadata } from "next";
import { ContactPageBody } from "@/components/home/ContactSection";

export const metadata: Metadata = {
  title: "Contact Housus | Speak to a KL Luxury Property Advisor",
  description:
    "Speak directly with a Housus Real Estate advisor in Kuala Lumpur. Arrange private viewings, request floor plans or discuss KL property investments.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <ContactPageBody />;
}
