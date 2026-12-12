import { NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { brands, products } from "@/db/schema";
import { apiError, parseId, readJson, withAdmin } from "@/lib/api";
import { CACHE_TAGS, invalidateCache } from "@/lib/cache";
import { deleteMediaUrls, isManagedMediaUrl } from "@/lib/media";
import { slugify } from "@/lib/utils";
import { taxonomyInput } from "@/lib/validation";

type P = { id: string };

async function deleteUnreferencedLogo(url: string | null | undefined) {
  if (!url || !isManagedMediaUrl(url)) return;
  const [used, productRows] = await Promise.all([
    db.select({ id: brands.id }).from(brands).where(eq(brands.logoUrl, url)).limit(1),
    db.select({ images: products.images, model3d: products.model3d }).from(products),
  ]);
  const usedByProduct = productRows.some((p) => p.images.includes(url) || p.model3d === url);
  if (used.length === 0 && !usedByProduct) await deleteMediaUrls([url]);
}

export const PUT = withAdmin<P>(async (req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");
  const input = taxonomyInput.parse(await readJson(req));
  const slug = input.slug ?? slugify(input.name);
  if (!slug) return apiError(400, "Could not derive a slug from the name");
  const [current] = await db
    .select({ slug: brands.slug, logoUrl: brands.logoUrl })
    .from(brands)
    .where(eq(brands.id, id))
    .limit(1);
  if (!current) return apiError(404, "Not found");
  const [row] = await db
    .update(brands)
    .set({ name: input.name, slug, description: input.description, logoUrl: input.logoUrl })
    .where(eq(brands.id, id))
    .returning({ id: brands.id });
  if (!row) return apiError(404, "Not found");
  invalidateCache(
    [CACHE_TAGS.brands, CACHE_TAGS.products],
    ["/", "/brands", `/brands/${current.slug}`, `/brands/${slug}`, "/products", "/admin/brands", "/admin/dashboard"],
  );
  if (current.logoUrl && current.logoUrl !== input.logoUrl) {
    try {
      await deleteUnreferencedLogo(current.logoUrl);
    } catch (error) {
      console.error("[admin/brands] logo cleanup failed", error);
    }
  }
  return NextResponse.json(row);
});

export const DELETE = withAdmin<P>(async (_req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");
  const [refs] = await db
    .select({ n: count() })
    .from(products)
    .where(eq(products.brandId, id));
  if (refs && refs.n > 0) {
    return apiError(
      409,
      `This brand is assigned to ${refs.n} ${refs.n === 1 ? "product" : "products"}. Reassign or delete those products before deleting the brand.`,
    );
  }
  const [row] = await db.delete(brands).where(eq(brands.id, id)).returning({ id: brands.id, logoUrl: brands.logoUrl });
  if (!row) return apiError(404, "Not found");
  invalidateCache([CACHE_TAGS.brands], ["/", "/brands", "/products", "/admin/brands", "/admin/dashboard"]);
  try {
    await deleteUnreferencedLogo(row.logoUrl);
  } catch (error) {
    console.error("[admin/brands] logo cleanup failed", error);
  }
  return NextResponse.json({ ok: true });
});
