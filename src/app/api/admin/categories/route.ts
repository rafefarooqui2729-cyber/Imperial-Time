import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { readJson, withAdmin } from "@/lib/api";
import { slugify } from "@/lib/utils";
import { taxonomyInput } from "@/lib/validation";

export const POST = withAdmin(async (req) => {
  const input = taxonomyInput.parse(await readJson(req));
  const slug = input.slug ?? slugify(input.name);
  if (!slug) return NextResponse.json({ error: "Could not derive a slug from the name" }, { status: 400 });
  const [row] = await db
    .insert(categories)
    .values({ name: input.name, slug, description: input.description,  })
    .returning({ id: categories.id });
  return NextResponse.json(row, { status: 201 });
});
