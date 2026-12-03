export const SITE_NAME = "Imperial Time Luxe";
export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "USD";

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
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: CURRENCY,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${CURRENCY} ${Math.round(price).toLocaleString("en-US")}`;
  }
}

/** Uploaded media is stored as `<uuid>-1600.webp` with `-480` and `-960` siblings. */
export function imageSrcSet(url: string): string | undefined {
  const m = url.match(/^(\/api\/media\/[a-f0-9-]{36})-1600\.webp$/);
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
