"use client";

import { useEffect, useState } from "react";
import { PRODUCT_COLORS, type ColorOption } from "@/lib/colors";
import { availabilityLabel, buildWhatsappLink, formatPrice } from "@/lib/utils";
import {
  ENQUIRY_TYPES,
  buildProductWhatsappMessage,
  generateEnquiryReference,
  type EnquiryType,
} from "@/lib/whatsapp";
import { ColorSwatchSelector } from "./ColorSwatches";
import WhatsAppEnquiry from "./WhatsAppEnquiry";

export default function ProductVariantEnquiry({
  product: p,
  colorOptions = PRODUCT_COLORS,
  productUrl,
  whatsappNumber,
  activeColor,
  selectedImageUrl,
  onSelectColor,
}: {
  product: {
    name: string;
    brandName: string;
    reference: string | null;
    price: number | null;
    soldOut: boolean;
    availability: string;
    colors: string[];
    description: string | null;
  };
  colorOptions?: readonly ColorOption[];
  productUrl: string;
  whatsappNumber: string;
  activeColor: ColorOption | null;
  selectedImageUrl?: string | null;
  onSelectColor: (slug: string) => void;
}) {
  const [enquiryType, setEnquiryType] = useState<EnquiryType>("Product Enquiry");
  const [customerNote, setCustomerNote] = useState("");
  const [enquiryRef, setEnquiryRef] = useState<string>("ITL-NEW-ENQUIRY");

  // Generate a fresh non-PII unique reference on mount (avoiding hydration mismatch)
  // and rotate to a new reference after each enquiry attempt.
  useEffect(() => {
    const id = requestAnimationFrame(() => setEnquiryRef(generateEnquiryReference()));
    return () => cancelAnimationFrame(id);
  }, []);

  const message = buildProductWhatsappMessage({
    enquiryRef,
    productName: p.name,
    brandName: p.brandName,
    reference: p.reference,
    price: p.price,
    soldOut: p.soldOut,
    availability: p.availability,
    activeColor,
    selectedImageUrl: selectedImageUrl ?? null,
    productUrl,
    enquiryType,
    customerMessage: customerNote,
  });

  const wa = buildWhatsappLink(whatsappNumber, message);

  const rotateEnquiryRef = () => {
    window.setTimeout(() => {
      setEnquiryRef(generateEnquiryReference());
    }, 80);
  };

  return (
    <>
      {p.colors.length > 0 && (
        <ColorSwatchSelector
          colors={p.colors}
          colorOptions={colorOptions}
          selectedSlug={activeColor?.slug ?? null}
          onSelect={onSelectColor}
          productName={p.name}
          variant="detail"
          className="mt-5"
        />
      )}

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3 border-y border-charcoal/15 py-6">
        <p className="serif text-4xl">{formatPrice(p.price)}</p>
        <p
          className={`eyebrow px-3 py-2 ${
            p.soldOut ? "bg-charcoal text-ivory" : "border border-burgundy text-burgundy"
          }`}
        >
          {availabilityLabel(p)}
        </p>
      </div>

      {p.description && (
        <div className="mt-8 space-y-4 leading-relaxed text-ink/85">
          {p.description.split(/\n{2,}/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      )}

      <div className="mt-8 space-y-4 border-t border-charcoal/15 pt-6 sm:mt-10">
        <div>
          <p className="eyebrow mb-2.5 text-stone">Enquiry type</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Enquiry type">
            {ENQUIRY_TYPES.map((type) => {
              const selected = enquiryType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setEnquiryType(type)}
                  aria-pressed={selected}
                  className={`inline-flex min-h-9 cursor-pointer items-center border px-3 py-1.5 text-[0.72rem] tracking-wide transition-colors ${
                    selected
                      ? "border-burgundy bg-burgundy/[0.06] font-medium text-ink ring-1 ring-burgundy"
                      : "border-charcoal/20 text-ink/80 hover:border-charcoal/50 hover:bg-paper"
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="wa-customer-note" className="label">
            Optional note
          </label>
          <input
            id="wa-customer-note"
            type="text"
            value={customerNote}
            onChange={(e) => setCustomerNote(e.currentTarget.value)}
            maxLength={300}
            placeholder="e.g. Wrist size, box & papers, or delivery city (optional)"
            className="field text-sm"
          />
        </div>

        <WhatsAppEnquiry
          className="pt-2"
          href={wa}
          configured={!!whatsappNumber}
          label={p.soldOut ? "Ask about similar pieces" : "Enquire on WhatsApp"}
          onEnquire={rotateEnquiryRef}
        />
      </div>
    </>
  );
}
