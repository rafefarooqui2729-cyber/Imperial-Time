"use client";

import { PRODUCT_COLORS, type ColorOption } from "@/lib/colors";
import { availabilityLabel, buildWhatsappLink, formatPrice } from "@/lib/utils";
import { ColorSwatchSelector } from "./ColorSwatches";
import WhatsAppEnquiry from "./WhatsAppEnquiry";

export default function ProductVariantEnquiry({
  product: p,
  colorOptions = PRODUCT_COLORS,
  productUrl,
  whatsappNumber,
  activeColor,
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
  onSelectColor: (slug: string) => void;
}) {
  const colorSuffix = activeColor ? ` (${activeColor.name})` : "";
  const colorLine = activeColor ? `Colour: ${activeColor.name}\n` : "";
  const trackedUrl = activeColor
    ? `${productUrl}?color=${encodeURIComponent(activeColor.slug)}`
    : productUrl;

  const message =
    `Hello Imperial Time Luxe, I am interested in the ${p.brandName} ${p.name}${colorSuffix}. Please share more details and availability.\n\n` +
    `Product: ${p.brandName} ${p.name}\n` +
    colorLine +
    (p.reference ? `Reference: ${p.reference}\n` : "") +
    `Price: ${formatPrice(p.price)}\n` +
    `Availability: ${availabilityLabel(p)}\n` +
    `Link: ${trackedUrl}`;

  const wa = buildWhatsappLink(whatsappNumber, message);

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

      <WhatsAppEnquiry
        key={wa}
        className="mt-8 sm:mt-10"
        href={wa}
        configured={!!whatsappNumber}
        label={p.soldOut ? "Ask about similar pieces" : "Enquire on WhatsApp"}
      />
    </>
  );
}
