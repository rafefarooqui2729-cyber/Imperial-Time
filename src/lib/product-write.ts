import "server-only";
import { eq } from "drizzle-orm";
import { ZodError } from "zod";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getAllColorOptions } from "@/lib/queries";
import { mergeUniqueProductImages, slugify } from "@/lib/utils";
import type { ProductInput } from "@/lib/validation";

/** Reject any colour slug not present in the predefined or custom colour database library. */
export async function assertKnownProductColors(input: ProductInput): Promise<void> {
  if (input.colors.length === 0 && Object.keys(input.colorImages).length === 0) return;
  const allColors = await getAllColorOptions();
  const known = new Set(allColors.map((c) => c.slug));
  const unknown = [
    ...new Set([
      ...input.colors.filter((s) => !known.has(s)),
      ...Object.keys(input.colorImages).filter((s) => !known.has(s)),
    ]),
  ];
  if (unknown.length > 0) {
    throw new ZodError([
      {
        code: "custom",
        path: ["colors"],
        message: `Unknown colour slug${unknown.length === 1 ? "" : "s"}: ${unknown.join(", ")}`,
      },
    ]);
  }
}

export async function uniqueProductSlug(base: string, excludeId?: number): Promise<string> {
  const root = slugify(base) || "timepiece";
  let candidate = root;
  for (let i = 2; i < 200; i++) {
    const rows = await db.select({ id: products.id }).from(products).where(eq(products.slug, candidate)).limit(1);
    if (!rows[0] || rows[0].id === excludeId) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

export function toRow(input: ProductInput, slug: string) {
  const allowedColors = new Set(input.colors);
  const colorImages: Record<string, string> = {};
  for (const [colorSlug, url] of Object.entries(input.colorImages ?? {})) {
    if (allowedColors.has(colorSlug)) colorImages[colorSlug] = url;
  }
  const images = mergeUniqueProductImages(input.images, colorImages);
  return {
    name: input.name,
    slug,
    reference: input.reference,
    brandId: input.brandId,
    categoryId: input.categoryId,
    price: input.price === null ? null : input.price.toFixed(2),
    description: input.description,
    images,
    colors: input.colors,
    colorImages,
    model3d: input.model3d,
    specifications: input.specifications,
    availability: input.availability,
    soldOut: input.soldOut,
    featured: input.featured,
  };
}
