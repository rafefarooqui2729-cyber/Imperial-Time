import type { Metadata } from "next";
import Link from "next/link";
import CatalogueFilters from "@/components/CatalogueFilters";
import Pagination from "@/components/Pagination";
import ProductCard from "@/components/ProductCard";
import { Reveal } from "@/components/Motion";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.keys(sp).length > 0;
  return {
    title: "The Collection",
    description: "Browse the Imperial Time Luxe collection of luxury watches. Search by brand, category, colour and price, then enquire via WhatsApp.",
    alternates: { canonical: "/products" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const isDemoMode = process.env.DEMO_MODE === "true";

  const { result, brands, categories, colors } = isDemoMode
    ? {
        result: {
          items: [],
          total: 0,
          page: 1,
          pageCount: 1,
        },
        brands: [],
        categories: [],
        colors: [],
      }
    : await (async () => {
        const {
          listBrands,
          listCategories,
          listProductColors,
          listProducts,
          parseFilters,
        } = await import("@/lib/queries");

        const filters = parseFilters(sp);

        const [result, brands, categories, colors] = await Promise.all([
          listProducts({ ...filters, pageSize: 12 }),
          listBrands(),
          listCategories(),
          listProductColors(),
        ]);

        return { result, brands, categories, colors };
      })();

  const values: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const s = Array.isArray(v) ? v[0] : v;
    if (s && k !== "page") values[k] = s;
  }

  return (
    <div className="pt-24 sm:pt-28 lg:pt-32">
      <header className="container-x grid gap-6 pb-10 sm:pb-12 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-8">
          <p className="eyebrow text-burgundy">The Horological Gallery</p>
          <h1 className="display mt-3 break-words text-[clamp(2.5rem,7.5vw,6.25rem)] sm:mt-4">
            The <em>Collection</em>
          </h1>
        </div>
        <p className="self-end text-sm leading-relaxed text-stone md:col-span-4 lg:col-span-3 lg:col-start-10">
          {result.total} {result.total === 1 ? "piece" : "pieces"}
          {Object.keys(values).length ? " match your selection" : " in the catalogue"}.
        </p>
      </header>

      <section className="container-x border-y border-charcoal/15 py-6 sm:py-8" aria-label="Filters">
        <CatalogueFilters
          brands={brands.map((b) => ({ name: b.name, slug: b.slug }))}
          categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
          colors={colors.map((c) => ({ name: c.name, slug: c.slug }))}
          values={values}
        />
      </section>

      <section className="container-x section-y-tight" aria-label="Products">
        {result.items.length === 0 ? (
          <div className="mx-auto max-w-xl py-12 text-center sm:py-16">
            <p className="display text-4xl sm:text-5xl">Nothing found.</p>
            <p className="mt-5 text-stone sm:mt-6">
              {Object.keys(values).length
                ? "No timepieces match these filters. Try widening your search."
                : "The catalogue is empty at the moment. Please check back soon."}
            </p>
            {Object.keys(values).length > 0 && (
              <Link href="/products" className="btn btn-line mt-8">Clear all filters</Link>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 lg:gap-x-8 lg:gap-y-16 xl:grid-cols-4">
            {result.items.map((p, i) => (
              <li key={p.id}>
                <Reveal y={24}>
                  <ProductCard product={p} priority={i < 3} />
                </Reveal>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={result.page} pageCount={result.pageCount} basePath="/products" params={values} />
      </section>
    </div>
  );
}
