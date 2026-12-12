import type { ColorOption } from "@/lib/colors";
import { formatPrice } from "@/lib/utils";

export const ENQUIRY_TYPES = [
  "Product Enquiry",
  "Price Enquiry",
  "Availability Enquiry",
] as const;

export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

/**
 * Generates a unique, non-PII enquiry reference per enquiry attempt,
 * e.g. ITL-20261212-7K4M9P.
 */
export function generateEnquiryReference(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let suffix = "";
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (const b of bytes) suffix += alphabet[b % alphabet.length];
  } else {
    for (let i = 0; i < 6; i++) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `ITL-${y}${m}${d}-${suffix}`;
}

export function resolveAbsoluteMediaUrl(
  url: string | null | undefined,
  baseUrl: string,
): string | null {
  const clean = url?.trim();
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) return clean;
  try {
    const origin = new URL(baseUrl).origin;
    return clean.startsWith("/") ? `${origin}${clean}` : `${origin}/${clean}`;
  } catch {
    return clean;
  }
}

export function formatWhatsappPrice(price: number | null | undefined): string {
  if (price === null || price === undefined) return "Price on Request";
  return formatPrice(price);
}

export function formatWhatsappAvailability(p: {
  soldOut: boolean;
  availability: string;
}): string {
  if (p.soldOut) return "Sold Out";
  if (p.availability === "limited") return "Limited Availability";
  if (p.availability === "on_request") return "Enquire for Availability";
  return "In Stock";
}

export function buildProductWhatsappMessage({
  enquiryRef,
  productName,
  brandName,
  reference,
  price,
  soldOut,
  availability,
  activeColor,
  selectedImageUrl,
  productUrl,
  enquiryType,
  customerMessage,
}: {
  enquiryRef: string;
  productName: string;
  brandName: string;
  reference: string | null;
  price: number | null;
  soldOut: boolean;
  availability: string;
  activeColor: ColorOption | null;
  selectedImageUrl: string | null;
  productUrl: string;
  enquiryType: EnquiryType;
  customerMessage?: string;
}): string {
  const trackedUrl = activeColor
    ? `${productUrl}?color=${encodeURIComponent(activeColor.slug)}`
    : productUrl;
  const absoluteImage = resolveAbsoluteMediaUrl(selectedImageUrl, productUrl);
  const colourName = activeColor ? activeColor.name : "Standard";
  const colourHex = activeColor ? activeColor.hex.toUpperCase() : "N/A";
  const note = customerMessage?.trim() || "No additional note";

  return [
    "IMPERIAL TIME LUXE",
    "NEW PRODUCT ENQUIRY",
    "",
    "ENQUIRY REFERENCE:",
    enquiryRef,
    "",
    "PRODUCT DETAILS",
    `Watch: ${productName}`,
    `Brand: ${brandName}`,
    `Model / Reference: ${reference?.trim() || "Not specified"}`,
    `Price: ${formatWhatsappPrice(price)}`,
    "",
    "CUSTOMER SELECTION",
    `Selected Colour: ${colourName}`,
    `Colour Code: ${colourHex}`,
    `Selected Image: ${absoluteImage || "Not available"}`,
    "",
    "PRODUCT INFORMATION",
    `Product Page: ${trackedUrl}`,
    `Availability: ${formatWhatsappAvailability({ soldOut, availability })}`,
    "",
    "CUSTOMER REQUIREMENT",
    `Enquiry Type: ${enquiryType}`,
    `Message: ${note}`,
    "",
    "Please assist with this enquiry.",
    "",
    "Thank you,",
    "Imperial Time Luxe",
  ].join("\n");
}
