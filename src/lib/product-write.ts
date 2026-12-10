import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { slugify } from "@/lib/utils";
import type { ProductInput } from "@/lib/validation";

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
  return {
    name: input.name,
    slug,
    reference: input.reference,
    brandId: input.brandId,
    categoryId: input.categoryId,
    price: input.price === null ? null : input.price.toFixed(2),
    description: input.description,
    images: input.images,
    colors: input.colors,
    model3d: input.model3d,
    specifications: input.specifications,
    availability: input.availability,
    soldOut: input.soldOut,
    featured: input.featured,
  };
}
