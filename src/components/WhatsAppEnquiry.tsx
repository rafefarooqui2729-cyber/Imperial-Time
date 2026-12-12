"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";

export default function WhatsAppEnquiry({
  href,
  label = "Enquire on WhatsApp",
  configured,
  variant = "solid",
  className = "",
  onEnquire,
}: {
  href: string;
  label?: string;
  configured: boolean;
  variant?: "solid" | "line";
  className?: string;
  onEnquire?: () => void;
}) {
  const [openedForHref, setOpenedForHref] = useState<string | null>(null);
  const opened = openedForHref === href;

  return (
    <div className={className}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          setOpenedForHref(href);
          onEnquire?.();
        }}
        className={`btn w-full gap-3 ${variant === "solid" ? "btn-whatsapp" : "btn-line"}`}
      >
        <MessageCircle size={16} aria-hidden /> {label}
      </a>
      <p className="mt-3 min-h-[2.5rem] text-xs leading-relaxed opacity-70" role="status" aria-live="polite">
        {opened
          ? "WhatsApp has been opened with your message. Nothing is sent or confirmed until you press send there — this is an enquiry, not an order."
          : configured
            ? "Opens WhatsApp with a pre-written message. No payment is taken online."
            : "The business WhatsApp number has not been configured yet; WhatsApp will ask you to choose a contact."}
      </p>
    </div>
  );
}
