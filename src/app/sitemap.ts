
import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSiteUrl();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/brands`, changeFrequency: "weekly", priority: 0.7 },
  ];

  if (process.env.DEMO_MODE === "true") {
    return staticPages;
  }

  const { allProductSlugs, listBrands } = await import("@/lib/queries");

  const [prods, brands] = await Promise.all([
    allProductSlugs(),
    listBrands(),
  ]);

  return [
    ...staticPages,
    ...brands.map((b) => ({
      url: `${site}/brands/${b.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...prods.map((p) => ({
      url: `${site}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
