import { NextResponse } from "next/server";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { productColors } from "@/db/schema";
import { apiError, parseId, readJson, withAdmin } from "@/lib/api";
import { CACHE_TAGS, invalidateCache } from "@/lib/cache";
import { PRODUCT_COLORS } from "@/lib/colors";
import { colorUpdateInput } from "@/lib/validation";

type P = { id: string };

export const PUT = withAdmin<P>(async (req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");

  const raw = await readJson(req);
  const input = colorUpdateInput.parse(raw);

  const [current] = await db
    .select()
    .from(productColors)
    .where(eq(productColors.id, id))
    .limit(1);
  if (!current) return apiError(404, "Custom colour not found");

  if (
    raw &&
    typeof raw === "object" &&
    "slug" in raw &&
    typeof (raw as { slug?: unknown }).slug === "string" &&
    (raw as { slug: string }).slug.trim().toLowerCase() !== current.slug
  ) {
    return apiError(400, "Custom colour slug cannot be changed after creation.");
  }

  const lowerName = input.name.toLowerCase();
  if (PRODUCT_COLORS.some((c) => c.name.trim().toLowerCase() === lowerName)) {
    return apiError(409, "A predefined colour with this name already exists.");
  }

  const [nameConflict] = await db
    .select({ id: productColors.id })
    .from(productColors)
    .where(and(sql`lower(${productColors.name}) = ${lowerName}`, ne(productColors.id, id)))
    .limit(1);

  if (nameConflict) {
    return apiError(409, "Another custom colour with this name already exists.");
  }

  const [row] = await db
    .update(productColors)
    .set({ name: input.name, hex: input.hex })
    .where(eq(productColors.id, id))
    .returning();

  if (!row) return apiError(404, "Custom colour not found");
  invalidateCache([CACHE_TAGS.colors], ["/", "/products", "/admin/products"]);
  return NextResponse.json(row);
});
