import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { brands } from "@/db/schema";
import { apiError, parseId, readJson, withAdmin } from "@/lib/api";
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
    .update(brands)
    .set({ name: input.name, slug, description: input.description, logoUrl: input.logoUrl, })
    .where(eq(brands.id, id))
    .returning({ id: brands.id });
  if (!row) return apiError(404, "Not found");
  return NextResponse.json(row);
});

export const DELETE = withAdmin<P>(async (_req, ctx) => {
  const id = parseId((await ctx.params).id);
  if (!id) return apiError(400, "Invalid id");
  const [row] = await db.delete(brands).where(eq(brands.id, id)).returning({ id: brands.id });
  if (!row) return apiError(404, "Not found");
  return NextResponse.json({ ok: true });
});
