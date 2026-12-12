import { NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { apiError, parseId, readJson, withAdmin } from "@/lib/api";
import { CACHE_TAGS, invalidateCache } from "@/lib/cache";
import { slugify } from "@/lib/utils";
import { taxonomyInput } from "@/lib/validation";

type P = { id: string };

export const PUT = withAdmin<P>(async (req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");
  const input = taxonomyInput.parse(await readJson(req));
  const slug = input.slug ?? slugify(input.name);
  if (!slug) return apiError(400, "Could not derive a slug from the name");
  const [row] = await db
    .update(categories)
    .set({ name: input.name, slug, description: input.description })
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  if (!row) return apiError(404, "Not found");
  invalidateCache([CACHE_TAGS.categories, CACHE_TAGS.products], ["/", "/products", "/admin/categories", "/admin/dashboard"]);
  return NextResponse.json(row);
});

export const DELETE = withAdmin<P>(async (_req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");
  const [refs] = await db
    .select({ n: count() })
    .from(products)
    .where(eq(products.categoryId, id));
  if (refs && refs.n > 0) {
    return apiError(
      409,
      `This category is assigned to ${refs.n} ${refs.n === 1 ? "product" : "products"}. Reassign those products before deleting the category.`,
    );
  }
  const [row] = await db.delete(categories).where(eq(categories.id, id)).returning({ id: categories.id });
  if (!row) return apiError(404, "Not found");
  invalidateCache([CACHE_TAGS.categories], ["/", "/products", "/admin/categories", "/admin/dashboard"]);
  return NextResponse.json({ ok: true });
});
