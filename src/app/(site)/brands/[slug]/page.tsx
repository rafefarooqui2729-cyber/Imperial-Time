import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CatalogueFilters from "@/components/CatalogueFilters";
import Pagination from "@/components/Pagination";
import ProductCard from "@/components/ProductCard";
import { truncate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  if (process.env.DEMO_MODE === "true") {
    return { title: "Brand not found", robots: { index: false } };
  }

  const { getBrandBySlug } = await import("@/lib/queries");
  const b = await getBrandBySlug(slug);

  if (!b) return { title: "Brand not found", robots: { index: false } };

  return {
    title: `${b.name} Watches`,
    description: b.description
      ? truncate(b.description, 158)
      : `Explore ${b.name} watches in the Imperial Time Luxe catalogue.`,
    alternates: { canonical: `/brands/${b.slug}` },
  };
}
export default async function BrandPage({ params, searchParams }: Props) {
  if (process.env.DEMO_MODE === "true") notFound();

  const { slug } = await params;
  const sp = await searchParams;

  const {
    getAllColorOptions,
    getBrandBySlug,
    listCategories,
    listProductColors,
    listProducts,
    parseFilters,
  } = await import("@/lib/queries");

  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  const filters = parseFilters(sp);

  const [result, categories, colors, colorOptions] = await Promise.all([
    listProducts({ ...filters, brand: brand.slug, pageSize: 12 }),
    listCategories(),
    listProductColors(),
    getAllColorOptions(),
  ]);
  const values: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const s = Array.isArray(v) ? v[0] : v;
    if (s && k !== "page" && k !== "brand") values[k] = s;
  }

  return (
    <div className="pt-24 sm:pt-28 lg:pt-32">
      <header className="container-x pb-10 sm:pb-12">
        <nav aria-label="Breadcrumb" className="eyebrow mb-4 flex flex-wrap items-center gap-2 text-stone sm:mb-6">
          <Link href="/brands" className="link-u">Brand index</Link> <span aria-hidden>/</span> {brand.name}
        </nav>
        <div className="grid gap-6 md:grid-cols-12 md:gap-8">
          <div className="flex flex-wrap items-center gap-5 md:col-span-8">
            {brand.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logoUrl} alt={`${brand.name} logo`} className="h-16 w-24 shrink-0 object-contain sm:h-20 sm:w-28" />
            )}
            <h1 className="display break-words text-[clamp(2.5rem,7.5vw,6.25rem)]">{brand.name}</h1>
          </div>
          {brand.description && <p className="self-end leading-relaxed text-stone md:col-span-4">{brand.description}</p>}
        </div>
      </header>
      <section className="container-x border-y border-charcoal/15 py-6 sm:py-8" aria-label="Filters">
        <CatalogueFilters brands={[]} hideBrand categories={categories.map((c) => ({ name: c.name, slug: c.slug }))} colors={colors} values={values} />
      </section>
      <section className="container-x section-y-tight">
        {result.items.length === 0 ? (
          <div className="mx-auto max-w-xl py-12 text-center sm:py-16">
            <p className="display text-4xl sm:text-5xl">No pieces yet.</p>
            <p className="mt-5 text-stone sm:mt-6">There are no {brand.name} pieces matching your selection.</p>
            <Link href="/products" className="btn btn-line mt-8">Browse the collection</Link>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10">
            {result.items.map((p) => (
              <li key={p.id} className="h-full">
                <ProductCard product={p} colorOptions={colorOptions} />
              </li>
            ))}
          </ul>
        )}
        <Pagination page={result.page} pageCount={result.pageCount} basePath={`/brands/${brand.slug}`} params={values} />
      </section>
    </div>
  );
}
