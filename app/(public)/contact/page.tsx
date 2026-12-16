import type { Metadata } from "next";
import { ContactPageBody } from "@/components/home/ContactSection";
import { getPublicProperties } from "@/lib/public-data";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Contact Housus | Speak to a KL Luxury Property Advisor",
  description:
    "Speak directly with a Housus Real Estate advisor in Kuala Lumpur. Arrange private viewings, request floor plans or discuss KL property investments.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const properties = await getPublicProperties();
  return <ContactPageBody properties={properties} />;
}
