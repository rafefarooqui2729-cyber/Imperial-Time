import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { readJson, withAdmin } from "@/lib/api";
import { CACHE_TAGS, invalidateCache } from "@/lib/cache";
import { assertKnownProductColors, toRow, uniqueProductSlug } from "@/lib/product-write";
import { productInput } from "@/lib/validation";

export const POST = withAdmin(async (req) => {
  const input = productInput.parse(await readJson(req));
  await assertKnownProductColors(input);
  const slug = input.slug ?? (await uniqueProductSlug(input.name));
  const [row] = await db.insert(products).values(toRow(input, slug)).returning({ id: products.id, slug: products.slug });
  invalidateCache([CACHE_TAGS.products], ["/", "/products", `/products/${row.slug}`, "/admin/products", "/admin/dashboard"]);
  return NextResponse.json(row, { status: 201 });
});
