/**
 * The colour palette used across the catalogue and the admin panel.
 *
 * Products store the slugs below (see `products.colors`), never free text, so the
 * public filter can only ever offer colours that exist on a real product.
 */
export type ColorOption = {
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

const byslug = new Map(PRODUCT_COLORS.map((c) => [c.slug, c]));

export function colorBySlug(slug: string): ColorOption | undefined {
  return byslug.get(slug);
}

export function colorName(slug: string): string {
  return byslug.get(slug)?.name ?? slug;
}

export function isColorSlug(value: string): boolean {
  return byslug.has(value);
}

/** Resolve stored slugs to palette entries, preserving the palette's order. */
export function resolveColors(slugs: readonly string[]): ColorOption[] {
  const set = new Set(slugs);
  return PRODUCT_COLORS.filter((c) => set.has(c.slug));
}
