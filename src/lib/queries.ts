import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { and, asc, desc, eq, gte, ilike, lte, ne, or, sql, count, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, productColors, products, type Spec } from "@/db/schema";
import { CACHE_TAGS } from "@/lib/cache";
import {
  colorBySlug,
  mergeColorLibraries,
  resolveColorInput,
  type ColorOption,
} from "@/lib/colors";

export type ProductItem = {
  id: number;
  name: string;
  slug: string;
  reference: string | null;
  brandId: number;
  brandName: string;
  brandSlug: string;
  categoryId: number | null;
  categoryName: string | null;
  categorySlug: string | null;
  price: number | null;
  description: string;
  images: string[];
  colors: string[];
  colorImages: Record<string, string>;
  model3d: string | null;
  specifications: Spec[];
  availability: string;
  soldOut: boolean;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const productColumns = {
  id: products.id,
  name: products.name,
  slug: products.slug,
  reference: products.reference,
  brandId: products.brandId,
  brandName: brands.name,
  brandSlug: brands.slug,
  categoryId: products.categoryId,
  categoryName: categories.name,
  categorySlug: categories.slug,
  price: products.price,
  description: products.description,
  images: products.images,
  colors: products.colors,
  colorImages: products.colorImages,
  model3d: products.model3d,
  specifications: products.specifications,
  availability: products.availability,
  soldOut: products.soldOut,
  featured: products.featured,
  createdAt: products.createdAt,
  updatedAt: products.updatedAt,
};

type Row = Omit<ProductItem, "price"> & { price: string | null };
const map = (r: Row): ProductItem => ({ ...r, price: r.price === null ? null : Number(r.price) });
const reviveDates = (item: ProductItem): ProductItem => ({
  ...item,
  createdAt: item.createdAt instanceof Date ? item.createdAt : new Date(item.createdAt),
  updatedAt: item.updatedAt instanceof Date ? item.updatedAt : new Date(item.updatedAt),
});

function baseSelect() {
  return db
    .select(productColumns)
    .from(products)
    .innerJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(categories, eq(products.categoryId, categories.id));
}

export type ProductFilters = {
  q?: string;
  brand?: string;
  brandCustom?: string;
  category?: string;
  categoryCustom?: string;
  color?: string;
  colorMode?: "custom";
  colorCustom?: string;
  colorUnknown?: boolean;
  invalidCustomFilter?: boolean;
  minPrice?: number;
  maxPrice?: number;
  availability?: "available" | "sold_out" | "all";
  availabilityCustom?: string;
  featured?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "name";
  page?: number;
  pageSize?: number;
};

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

async function runListProducts(f: ProductFilters = {}) {
  const pageSize = Math.min(Math.max(f.pageSize ?? 12, 1), 60);
  const page = Math.max(f.page ?? 1, 1);
  const conds: (SQL | undefined)[] = [];
  const q = f.q?.trim();
  if (q) {
    const like = `%${escapeLike(q)}%`;
    conds.push(or(ilike(products.name, like), ilike(brands.name, like), ilike(products.reference, like)));
  }
  if (f.brand) conds.push(eq(brands.slug, f.brand));
  else if (f.brandCustom) {
    const like = `%${escapeLike(f.brandCustom)}%`;
    conds.push(or(ilike(brands.name, like), ilike(brands.slug, like)));
  }
  if (f.category) conds.push(eq(categories.slug, f.category));
  else if (f.categoryCustom) {
    const like = `%${escapeLike(f.categoryCustom)}%`;
    conds.push(or(ilike(categories.name, like), ilike(categories.slug, like)));
  }
  if (f.colorUnknown || f.invalidCustomFilter) {
    conds.push(sql`false`);
  } else if (f.colorMode === "custom") {
    const cleanCustom = f.colorCustom?.trim();
    if (!cleanCustom) {
      conds.push(sql`false`);
    } else {
      const allColors = await getAllColorOptions();
      const matched = resolveColorInput(cleanCustom, allColors);
      if (matched) conds.push(sql`${products.colors} @> ${JSON.stringify([matched.slug])}::jsonb`);
      else conds.push(sql`false`);
    }
  } else if (f.color) {
    const allColors = await getAllColorOptions();
    const matched = colorBySlug(f.color, allColors) ?? resolveColorInput(f.color, allColors);
    if (matched) conds.push(sql`${products.colors} @> ${JSON.stringify([matched.slug])}::jsonb`);
  }
  if (f.minPrice !== undefined) conds.push(gte(products.price, String(f.minPrice)));
  if (f.maxPrice !== undefined) conds.push(lte(products.price, String(f.maxPrice)));
  if (f.availability === "available") conds.push(eq(products.soldOut, false));
  else if (f.availability === "sold_out") conds.push(eq(products.soldOut, true));
  else if (f.availabilityCustom) {
    const raw = f.availabilityCustom;
    const slugLike = raw.replace(/\s+/g, "_");
    conds.push(
      or(
        ilike(products.availability, `%${escapeLike(raw)}%`),
        ilike(products.availability, `%${escapeLike(slugLike)}%`),
      ),
    );
  }
  if (f.featured) conds.push(eq(products.featured, true));
  const where = and(...conds);

  const order =
    f.sort === "price_asc"
      ? [sql`${products.price} asc nulls last`, desc(products.createdAt)]
      : f.sort === "price_desc"
        ? [sql`${products.price} desc nulls last`, desc(products.createdAt)]
        : f.sort === "name"
          ? [asc(products.name)]
          : [desc(products.createdAt), desc(products.id)];

  const needsBrandJoin = Boolean(q || f.brand || f.brandCustom);
  const needsCategoryJoin = Boolean(f.category || f.categoryCustom);

  const countQuery = (() => {
    if (needsBrandJoin && needsCategoryJoin) {
      return db
        .select({ n: count() })
        .from(products)
        .innerJoin(brands, eq(products.brandId, brands.id))
        .leftJoin(categories, eq(products.categoryId, categories.id))
        .where(where);
    }
    if (needsBrandJoin) {
      return db
        .select({ n: count() })
        .from(products)
        .innerJoin(brands, eq(products.brandId, brands.id))
        .where(where);
    }
    if (needsCategoryJoin) {
      return db
        .select({ n: count() })
        .from(products)
        .leftJoin(categories, eq(products.categoryId, categories.id))
        .where(where);
    }
    return db.select({ n: count() }).from(products).where(where);
  })();

  const [rows, totalRows] = await Promise.all([
    baseSelect()
      .where(where)
      .orderBy(...order)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    countQuery,
  ]);
  const total = totalRows[0]?.n ?? 0;
  return {
    items: rows.map(map),
    total,
    page,
    pageSize,
    pageCount: Math.max(Math.ceil(total / pageSize), 1),
  };
}

const listProductsCached = unstable_cache(
  async (serializedKey: string) => runListProducts(JSON.parse(serializedKey) as ProductFilters),
  ["list-products"],
  { tags: [CACHE_TAGS.products, CACHE_TAGS.brands, CACHE_TAGS.categories, CACHE_TAGS.colors], revalidate: 120 },
);

export const listProducts = cache(async (f: ProductFilters = {}) => {
  const res = await listProductsCached(JSON.stringify(f));
  return { ...res, items: res.items.map(reviveDates) };
});

const getProductCountCached = unstable_cache(
  async () => {
    const [row] = await db.select({ n: count() }).from(products);
    return row?.n ?? 0;
  },
  ["product-count"],
  { tags: [CACHE_TAGS.products], revalidate: 120 },
);

export const getProductCount = cache(async () => getProductCountCached());

const getProductBySlugCached = unstable_cache(
  async (slug: string) => {
    const rows = await baseSelect().where(eq(products.slug, slug)).limit(1);
    return rows[0] ? map(rows[0]) : null;
  },
  ["product-by-slug"],
  { tags: [CACHE_TAGS.products, CACHE_TAGS.brands, CACHE_TAGS.categories], revalidate: 120 },
);

export const getProductBySlug = cache(async (slug: string) => {
  const item = await getProductBySlugCached(slug);
  return item ? reviveDates(item) : null;
});

export async function getProductById(id: number) {
  const rows = await baseSelect().where(eq(products.id, id)).limit(1);
  return rows[0] ? map(rows[0]) : null;
}

const getRelatedProductsCached = unstable_cache(
  async (id: number, brandId: number, categoryId: number | null, limit: number) => {
    const rows = await baseSelect()
      .where(
        and(
          ne(products.id, id),
          categoryId
            ? or(eq(products.brandId, brandId), eq(products.categoryId, categoryId))
            : eq(products.brandId, brandId),
        ),
      )
      .orderBy(desc(products.featured), desc(products.createdAt))
      .limit(limit);
    return rows.map(map);
  },
  ["related-products"],
  { tags: [CACHE_TAGS.products, CACHE_TAGS.brands, CACHE_TAGS.categories], revalidate: 120 },
);

export async function getRelatedProducts(p: ProductItem, limit = 4) {
  const items = await getRelatedProductsCached(p.id, p.brandId, p.categoryId, limit);
  return items.map(reviveDates);
}

const getFeaturedProductsCached = unstable_cache(
  async (limit: number) => {
    const rows = await baseSelect()
      .where(eq(products.featured, true))
      .orderBy(desc(products.createdAt))
      .limit(limit);
    return rows.map(map);
  },
  ["featured-products"],
  { tags: [CACHE_TAGS.products, CACHE_TAGS.brands, CACHE_TAGS.categories], revalidate: 120 },
);

export const getFeaturedProducts = cache(async (limit = 6) => {
  const items = await getFeaturedProductsCached(limit);
  return items.map(reviveDates);
});

const listBrandsCached = unstable_cache(
  async () =>
    db
      .select({
        id: brands.id,
        name: brands.name,
        slug: brands.slug,
        description: brands.description,
        logoUrl: brands.logoUrl,
        productCount: sql<number>`count(${products.id})::int`,
      })
      .from(brands)
      .leftJoin(products, eq(products.brandId, brands.id))
      .groupBy(brands.id)
      .orderBy(asc(brands.name)),
  ["list-brands"],
  { tags: [CACHE_TAGS.brands, CACHE_TAGS.products], revalidate: 120 },
);

export const listBrands = cache(async () => listBrandsCached());

const listCategoriesCached = unstable_cache(
  async () =>
    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        productCount: sql<number>`count(${products.id})::int`,
      })
      .from(categories)
      .leftJoin(products, eq(products.categoryId, categories.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.name)),
  ["list-categories"],
  { tags: [CACHE_TAGS.categories, CACHE_TAGS.products], revalidate: 120 },
);

export const listCategories = cache(async () => listCategoriesCached());

const getBrandBySlugCached = unstable_cache(
  async (slug: string) => {
    const rows = await db.select().from(brands).where(eq(brands.slug, slug)).limit(1);
    return rows[0] ?? null;
  },
  ["brand-by-slug"],
  { tags: [CACHE_TAGS.brands], revalidate: 120 },
);

export const getBrandBySlug = cache(async (slug: string) => getBrandBySlugCached(slug));

const getAllColorOptionsCached = unstable_cache(
  async (): Promise<ColorOption[]> => {
    const custom = await db
      .select({
        id: productColors.id,
        name: productColors.name,
        slug: productColors.slug,
        hex: productColors.hex,
      })
      .from(productColors)
      .orderBy(asc(productColors.createdAt), asc(productColors.id));
    return mergeColorLibraries(custom);
  },
  ["all-color-options"],
  { tags: [CACHE_TAGS.colors], revalidate: 300 },
);

/** Full runtime colour library: 12 predefined colours + database-backed custom colours. */
export const getAllColorOptions = cache(async (): Promise<ColorOption[]> => getAllColorOptionsCached());

const listProductColorsCached = unstable_cache(
  async () => {
    const [slugRows, allColors] = await Promise.all([
      db.execute<{ slug: string }>(
        sql`select distinct jsonb_array_elements_text(${products.colors}) as slug from ${products}`,
      ),
      getAllColorOptionsCached(),
    ]);
    const present = new Set(slugRows.rows.map((r) => r.slug));
    return allColors.filter((c) => present.has(c.slug)).map(({ name, slug }) => ({ name, slug }));
  },
  ["list-product-colors"],
  { tags: [CACHE_TAGS.products, CACHE_TAGS.colors], revalidate: 120 },
);

/** Colours at least one product is genuinely available in, in combined palette order. */
export const listProductColors = cache(async () => listProductColorsCached());

export async function getDashboardStats() {
  const [[totals], [brandTotals], [categoryTotals], recent, recentUpdated] = await Promise.all([
    db
      .select({
        total: count(),
        available: sql<number>`count(*) filter (where ${products.soldOut} = false)::int`,
        soldOut: sql<number>`count(*) filter (where ${products.soldOut} = true)::int`,
        featured: sql<number>`count(*) filter (where ${products.featured} = true)::int`,
      })
      .from(products),
    db.select({ n: count() }).from(brands),
    db.select({ n: count() }).from(categories),
    baseSelect().orderBy(desc(products.createdAt), desc(products.id)).limit(6),
    baseSelect().orderBy(desc(products.updatedAt), desc(products.id)).limit(5),
  ]);
  return {
    ...totals,
    totalBrands: brandTotals?.n ?? 0,
    totalCategories: categoryTotals?.n ?? 0,
    recent: recent.map(map),
    recentUpdated: recentUpdated.map(map),
  };
}

export async function allProductSlugs() {
  return db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products);
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): ProductFilters {
  const one = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const num = (k: string) => {
    const v = one(k);
    if (v === undefined || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const sort = one("sort");

  const brandMode = one("brand_mode");
  const brandCustom = brandMode === "custom" ? one("custom_brand")?.trim().slice(0, 100) || undefined : undefined;
  const brandInvalidCustom = brandMode === "custom" && !brandCustom;
  const brand = brandMode === "custom" ? undefined : one("brand")?.slice(0, 100);

  const categoryMode = one("category_mode");
  const categoryCustom =
    categoryMode === "custom" ? one("custom_category")?.trim().slice(0, 100) || undefined : undefined;
  const categoryInvalidCustom = categoryMode === "custom" && !categoryCustom;
  const category = categoryMode === "custom" ? undefined : one("category")?.slice(0, 100);

  const avMode = one("availability_mode");
  const availabilityCustom =
    avMode === "custom" ? one("custom_availability")?.trim().slice(0, 100) || undefined : undefined;
  const avInvalidCustom = avMode === "custom" && !availabilityCustom;
  const av = one("availability");
  const availability = avMode === "custom" ? "all" : av === "available" || av === "sold_out" ? av : "all";

  const colorMode = one("color_mode") === "custom" ? ("custom" as const) : undefined;
  const colorCustomRaw = colorMode === "custom" ? one("custom_color")?.trim().slice(0, 100) || undefined : undefined;
  const colorInvalidCustom = Boolean(colorMode === "custom" && !colorCustomRaw);
  const rawColor = one("color")?.trim().toLowerCase().slice(0, 60);
  const color = colorMode === "custom" ? undefined : rawColor || undefined;

  return {
    q: one("q")?.slice(0, 100),
    brand,
    brandCustom,
    category,
    categoryCustom,
    color,
    colorMode,
    colorCustom: colorCustomRaw,
    colorUnknown: false,
    invalidCustomFilter: brandInvalidCustom || categoryInvalidCustom || avInvalidCustom || colorInvalidCustom,
    minPrice: num("min"),
    maxPrice: num("max"),
    availability,
    availabilityCustom,
    sort: sort === "price_asc" || sort === "price_desc" || sort === "name" ? sort : "newest",
    page: Math.min(Math.max(Math.floor(num("page") ?? 1) || 1, 1), 500),
  };
}
