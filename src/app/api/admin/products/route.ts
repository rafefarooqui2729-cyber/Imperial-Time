import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { readJson, withAdmin } from "@/lib/api";
import { toRow, uniqueProductSlug } from "@/lib/product-write";
import { productInput } from "@/lib/validation";

export const POST = withAdmin(async (req) => {
  const input = productInput.parse(await readJson(req));
  const slug = input.slug ?? (await uniqueProductSlug(input.name));
  const [row] = await db.insert(products).values(toRow(input, slug)).returning({ id: products.id, slug: products.slug });
  return NextResponse.json(row, { status: 201 });
});
