import type { Metadata } from "next";
import { ContactPageBody } from "@/components/home/ContactSection";

export const metadata: Metadata = { title: "Contact | Housus Real Estate" };

export default function ContactPage() {
  return <ContactPageBody />;
}
