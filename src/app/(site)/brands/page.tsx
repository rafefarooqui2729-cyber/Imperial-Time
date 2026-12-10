import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brand Index",
  description: "Browse luxury watch brands in the Imperial Time Luxe catalogue.",
  alternates: { canonical: "/brands" },
};

export default async function BrandsPage() {
  const isDemoMode = process.env.DEMO_MODE === "true";

  const brands = isDemoMode
    ? []
    : await (async () => {
        const { listBrands } = await import("@/lib/queries");
        return listBrands();
      })();
  return (
    <div className="container-x pb-20 pt-24 sm:pb-24 sm:pt-28 lg:pt-32">
      <p className="eyebrow text-burgundy">The Houses</p>
      <h1 className="display mt-3 text-[clamp(2.5rem,7.5vw,6.25rem)] sm:mt-4">
        Brand <em>Index</em>
      </h1>
      {brands.length === 0 ? (
        <p className="mt-12 text-stone">No brands have been added yet.</p>
      ) : (
        <ul className="mt-10 border-t border-charcoal/20 sm:mt-14">
          {brands.map((b, i) => (
            <li key={b.id} className="border-b border-charcoal/20">
              <Link href={`/brands/${b.slug}`} className="group grid gap-3 py-6 transition-all duration-500 hover:pl-3 hover:text-burgundy sm:py-8 md:grid-cols-12 md:items-baseline">
                <span className="eyebrow text-stone md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex items-center gap-4 md:col-span-5">
                  {b.logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.logoUrl} alt="" loading="lazy" className="h-12 w-16 shrink-0 object-contain" />
                  )}
                  <span className="serif break-words text-[clamp(2rem,4.5vw,4rem)] font-light leading-none">{b.name}</span>
                </span>
                <span className="text-sm text-stone md:col-span-5">{b.description}</span>
                <span className="eyebrow text-stone md:col-span-1 md:text-right">{b.productCount}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
