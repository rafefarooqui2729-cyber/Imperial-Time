export const SITE_NAME = "Imperial Time Luxe";

/** Prices are stored as plain rupee amounts; the display currency is Indian Rupees. */
export const CURRENCY = "INR";

/** Live slug-field sanitiser: keeps a trailing hyphen so typing remains natural. */
export function slugInput(input: string): string {
  return input
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-");
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function formatPrice(price: number | null | undefined): string {
  if (price === null || price === undefined) return "Price on request";
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: CURRENCY,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `₹${Math.round(price).toLocaleString("en-IN")}`;
  }
}

/** Uploaded media is stored as `<uuid>-1600.webp` with `-480` and `-960` siblings. */
export function imageSrcSet(url: string): string | undefined {
  const m = url.match(
    /^((?:\/api\/media\/|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/media\/)[a-f0-9-]{36})-1600\.webp$/,
  );
  if (!m) return undefined;
  return `${m[1]}-480.webp 480w, ${m[1]}-960.webp 960w, ${m[1]}-1600.webp 1600w`;
}

export function availabilityLabel(p: { soldOut: boolean; availability: string }): string {
  if (p.soldOut) return "Sold out";
  if (p.availability === "limited") return "Limited availability";
  if (p.availability === "on_request") return "Available on request";
  return "Available";
}

export function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}

/** Only allow absolute HTTPS links in rendered social/config links. */
export function safeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return /^https:\/\/[^\s"'<>]+$/i.test(url) ? url : null;
}

export function buildWhatsappLink(number: string, message: string): string {
  const text = encodeURIComponent(message);
  return number
    ? `https://wa.me/${number}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export const MAX_PRODUCT_IMAGES = 12;

export function mergeUniqueProductImages(
  images: readonly string[],
  colorImages?: Readonly<Record<string, string>> | null,
): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const url of images) {
    if (url && !seen.has(url)) {
      seen.add(url);
      merged.push(url);
    }
  }
  if (colorImages) {
    for (const url of Object.values(colorImages)) {
      if (url && !seen.has(url)) {
        seen.add(url);
        merged.push(url);
      }
    }
  }
  return merged;
}

export function resolveColorImageUrl(
  images: readonly string[],
  colorImages: Readonly<Record<string, string>> | null | undefined,
  colorSlug: string | null | undefined,
): string | undefined {
  if (colorSlug && colorImages) {
    const mapped = colorImages[colorSlug];
    if (mapped) return mapped;
  }
  return images[0];
}
