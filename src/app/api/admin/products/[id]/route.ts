import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { brands, products } from "@/db/schema";
import { apiError, parseId, readJson, withAdmin } from "@/lib/api";
import { CACHE_TAGS, invalidateCache } from "@/lib/cache";
import { deleteMediaUrls, isManagedMediaUrl } from "@/lib/media";
import { assertKnownProductColors, toRow, uniqueProductSlug } from "@/lib/product-write";
import { productInput, productPatch } from "@/lib/validation";

type P = { id: string };

async function deleteUnreferencedMedia(urls: (string | null | undefined)[]) {
  const candidates = [...new Set(urls.filter((u): u is string => !!u && isManagedMediaUrl(u)))];
  if (candidates.length === 0) return;
  const [rows, logoRows] = await Promise.all([
    db.select({ images: products.images, model3d: products.model3d }).from(products),
    db.select({ logoUrl: brands.logoUrl }).from(brands),
  ]);
  const inUse = new Set<string>();
  for (const r of rows) {
    for (const img of r.images) inUse.add(img);
    if (r.model3d) inUse.add(r.model3d);
  }
  for (const r of logoRows) if (r.logoUrl) inUse.add(r.logoUrl);
  const unused = candidates.filter((u) => !inUse.has(u));
  if (unused.length > 0) await deleteMediaUrls(unused);
}

export const PUT = withAdmin<P>(async (req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");
  const input = productInput.parse(await readJson(req));
  await assertKnownProductColors(input);
  const [prev] = await db
    .select({ slug: products.slug, images: products.images, model3d: products.model3d })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!prev) return apiError(404, "Product not found");
  const slug = input.slug ?? (await uniqueProductSlug(input.name, id));
  const [row] = await db
    .update(products)
    .set({ ...toRow(input, slug), updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning({ id: products.id, slug: products.slug });
  if (!row) return apiError(404, "Product not found");
  invalidateCache(
    [CACHE_TAGS.products],
    ["/", "/products", `/products/${prev.slug}`, `/products/${row.slug}`, "/admin/products", "/admin/dashboard"],
  );
  const nextUrls = new Set([...input.images, ...(input.model3d ? [input.model3d] : [])]);
  const removed = [...prev.images, prev.model3d].filter((u): u is string => !!u && !nextUrls.has(u));
  try {
    await deleteUnreferencedMedia(removed);
  } catch (error) {
    console.error("[admin/products] media cleanup failed", error);
  }
  return NextResponse.json(row);
});

export const PATCH = withAdmin<P>(async (req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");
  const patch = productPatch.parse(await readJson(req));
  const [row] = await db
    .update(products)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning({ id: products.id, slug: products.slug });
  if (!row) return apiError(404, "Product not found");
  invalidateCache([CACHE_TAGS.products], ["/", "/products", `/products/${row.slug}`, "/admin/products", "/admin/dashboard"]);
  return NextResponse.json({ ok: true });
});

export const DELETE = withAdmin<P>(async (_req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");
  const [row] = await db.delete(products).where(eq(products.id, id)).returning({ slug: products.slug, images: products.images, model3d: products.model3d });
  if (!row) return apiError(404, "Product not found");
  invalidateCache([CACHE_TAGS.products], ["/", "/products", `/products/${row.slug}`, "/admin/products", "/admin/dashboard"]);
  try {
    await deleteUnreferencedMedia([...row.images, row.model3d]);
  } catch (error) {
    console.error("[admin/products] media cleanup failed", error);
  }
  return NextResponse.json({ ok: true });
});
