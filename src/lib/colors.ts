/**
 * The colour palette used across the catalogue and the admin panel.
 *
 * Predefined colours below can be extended by database-backed custom colours
 * in `product_colors`. Products store colour slugs in `products.colors`.
 */
export type ColorOption = {
  id?: number;
  slug: string;
  name: string;
  /** Swatch colour only — never used to describe the watch itself. */
  hex: string;
};

export const PRODUCT_COLORS: ColorOption[] = [
  { slug: "black", name: "Black", hex: "#1b1a19" },
  { slug: "white", name: "White", hex: "#f5f2ea" },
  { slug: "silver", name: "Silver", hex: "#c3c7c9" },
  { slug: "gold", name: "Gold", hex: "#c2a15a" },
  { slug: "rose-gold", name: "Rose Gold", hex: "#d7a394" },
  { slug: "champagne", name: "Champagne", hex: "#e2d3b4" },
  { slug: "blue", name: "Blue", hex: "#2b4a6f" },
  { slug: "green", name: "Green", hex: "#2f5a45" },
  { slug: "brown", name: "Brown", hex: "#6a4832" },
  { slug: "grey", name: "Grey", hex: "#8b8b87" },
  { slug: "red", name: "Red", hex: "#7c1f28" },
  { slug: "mother-of-pearl", name: "Mother of Pearl", hex: "#efe8da" },
];

export const PREDEFINED_COLOR_SLUGS = new Set(PRODUCT_COLORS.map((c) => c.slug));
const bySlug = new Map(PRODUCT_COLORS.map((c) => [c.slug, c]));

const FALLBACK_HEX = "#8b8b87";

function fallbackColorName(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || slug;
}

/** Combine the 12 predefined colours with custom database colours, deduplicated by slug. */
export function mergeColorLibraries(customColors?: readonly ColorOption[] | null): ColorOption[] {
  if (!customColors?.length) return PRODUCT_COLORS;
  const seen = new Set(PREDEFINED_COLOR_SLUGS);
  const custom: ColorOption[] = [];
  for (const c of customColors) {
    if (!c.slug || seen.has(c.slug)) continue;
    seen.add(c.slug);
    custom.push({
      ...(c.id !== undefined ? { id: c.id } : {}),
      slug: c.slug,
      name: c.name,
      hex: c.hex,
    });
  }
  return [...PRODUCT_COLORS, ...custom];
}

export function colorBySlug(slug: string, palette: readonly ColorOption[] = PRODUCT_COLORS): ColorOption | undefined {
  if (palette === PRODUCT_COLORS) return bySlug.get(slug);
  return palette.find((c) => c.slug === slug) ?? bySlug.get(slug);
}

export function colorName(slug: string, palette: readonly ColorOption[] = PRODUCT_COLORS): string {
  return colorBySlug(slug, palette)?.name ?? slug;
}

export function isColorSlug(value: string, palette: readonly ColorOption[] = PRODUCT_COLORS): boolean {
  if (palette === PRODUCT_COLORS) return bySlug.has(value);
  return palette.some((c) => c.slug === value);
}

/** Case-insensitively resolve an input colour name or slug against a colour library. */
export function resolveColorInput(
  input: string,
  palette: readonly ColorOption[] = PRODUCT_COLORS,
): ColorOption | undefined {
  const clean = input.trim().toLowerCase();
  if (!clean) return undefined;
  return palette.find((c) => c.slug.toLowerCase() === clean || c.name.trim().toLowerCase() === clean);
}

/**
 * Resolve stored slugs to palette entries, preserving palette order and
 * never silently dropping stored custom colour slugs.
 */
export function resolveColors(
  slugs: readonly string[],
  palette: readonly ColorOption[] = PRODUCT_COLORS,
): ColorOption[] {
  if (slugs.length === 0) return [];
  const cleanSlugs = [...new Set(slugs.map((s) => s.trim()).filter(Boolean))];
  const set = new Set(cleanSlugs);
  const resolved = palette.filter((c) => set.has(c.slug));
  if (resolved.length === cleanSlugs.length) return resolved;

  const found = new Set(resolved.map((c) => c.slug));
  const extras: ColorOption[] = [];
  for (const slug of cleanSlugs) {
    if (!found.has(slug)) {
      found.add(slug);
      extras.push({ slug, name: fallbackColorName(slug), hex: FALLBACK_HEX });
    }
  }
  return [...resolved, ...extras];
}
