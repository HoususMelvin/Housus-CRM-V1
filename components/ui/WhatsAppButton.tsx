import { MessageCircle } from "lucide-react";
import { Button } from "./SiteButton";
import { whatsappLink } from "@/lib/utils";

export function WhatsAppButton({
  message = "Hi Housus, I'd like to know more.",
  label = "WhatsApp us",
  variant = "primary",
  className,
  phone,
}: {
  message?: string;
  label?: string;
  variant?: "primary" | "secondary";
  className?: string;
  phone?: string;
}) {
  return (
    <Button href={whatsappLink(message, phone)} external variant={variant} className={className}>
      <MessageCircle className="h-4 w-4" aria-hidden />
      {label}
    </Button>
  );
}
