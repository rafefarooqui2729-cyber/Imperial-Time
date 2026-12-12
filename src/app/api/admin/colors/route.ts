import { NextResponse } from "next/server";
import { eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { productColors } from "@/db/schema";
import { apiError, readJson, withAdmin } from "@/lib/api";
import { CACHE_TAGS, invalidateCache } from "@/lib/cache";
import { PREDEFINED_COLOR_SLUGS, PRODUCT_COLORS } from "@/lib/colors";
import { getAllColorOptions } from "@/lib/queries";
import { slugify } from "@/lib/utils";
import { colorCreateInput, slugRegex } from "@/lib/validation";

export const GET = withAdmin(async () => {
  const colors = await getAllColorOptions();
  return NextResponse.json({ colors });
});

export const POST = withAdmin(async (req) => {
  const input = colorCreateInput.parse(await readJson(req));
  const slug = slugify(input.name).slice(0, 60);
  if (!slug || !slugRegex.test(slug)) {
    return apiError(400, "Could not derive a valid slug from the colour name.");
  }

  const lowerName = input.name.toLowerCase();
  if (PREDEFINED_COLOR_SLUGS.has(slug)) {
    return apiError(409, "A predefined colour already uses this slug.");
  }
  if (PRODUCT_COLORS.some((c) => c.name.trim().toLowerCase() === lowerName)) {
    return apiError(409, "A predefined colour with this name already exists.");
  }

  const [conflict] = await db
    .select({ id: productColors.id, name: productColors.name, slug: productColors.slug })
    .from(productColors)
    .where(or(eq(productColors.slug, slug), sql`lower(${productColors.name}) = ${lowerName}`))
    .limit(1);

  if (conflict) {
    return apiError(
      409,
      conflict.name.toLowerCase() === lowerName
        ? "A custom colour with this name already exists."
        : `A custom colour already uses the slug "${conflict.slug}".`,
    );
  }

  const [row] = await db
    .insert(productColors)
    .values({ name: input.name, slug, hex: input.hex })
    .returning();

  invalidateCache([CACHE_TAGS.colors], ["/", "/products", "/admin/products"]);
  return NextResponse.json(row, { status: 201 });
});
