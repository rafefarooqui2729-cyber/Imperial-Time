import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import ProductShowcase from "@/components/ProductShowcase";
import { getSiteUrl, getWhatsappNumber } from "@/lib/settings";
import { CURRENCY, truncate } from "@/lib/utils";
import { colorName } from "@/lib/colors";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  if (process.env.DEMO_MODE === "true") {
    return { title: "Piece not found", robots: { index: false } };
  }

  const { getProductBySlug } = await import("@/lib/queries");
  const p = await getProductBySlug(slug);

  if (!p) return { title: "Piece not found", robots: { index: false } };

  const title = `${p.brandName} ${p.name}`;
  const description = p.description
    ? truncate(p.description.replace(/\s+/g, " "), 158)
    : `${title} — enquire about availability and details via WhatsApp.`;

  return {
    title,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `/products/${p.slug}`,
      images: p.images[0] ? [p.images[0]] : ["/images/hero-poster.jpg"],
    },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  if (process.env.DEMO_MODE === "true") notFound();

  const { slug } = await params;
  const sp = await searchParams;
  const initialColorSlug = typeof sp?.color === "string" ? sp.color.trim().toLowerCase() : null;

  const { getAllColorOptions, getProductBySlug, getRelatedProducts } =
    await import("@/lib/queries");

  const p = await getProductBySlug(slug);
  if (!p) notFound();

  const [related, number, site, colorOptions] = await Promise.all([
    getRelatedProducts(p, 4),
    getWhatsappNumber(),
    getSiteUrl(),
    getAllColorOptions(),
  ]);

  const url = `${site}/products/${p.slug}`;

  const abs = (u: string) => (u.startsWith("http") ? u : `${site}${u}`);
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    brand: { "@type": "Brand", name: p.brandName },
    url,
  };
  if (p.description) jsonLd.description = p.description;
  if (p.images.length) jsonLd.image = p.images.map(abs);
  if (p.reference) jsonLd.sku = p.reference;
  if (p.colors.length) jsonLd.color = p.colors.map((s) => colorName(s, colorOptions));
  if (p.price !== null && p.availability !== "on_request") {
    jsonLd.offers = {
      "@type": "Offer",
      url,
      price: p.price,
      priceCurrency: CURRENCY,
      availability: p.soldOut
        ? "https://schema.org/SoldOut"
        : p.availability === "limited"
          ? "https://schema.org/LimitedAvailability"
          : "https://schema.org/InStock",
    };
  }

  return (
    <div className="pt-24 sm:pt-28 lg:pt-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="container-x pb-16 sm:pb-20">
        <nav aria-label="Breadcrumb" className="eyebrow mb-6 flex flex-wrap gap-2 text-stone sm:mb-8">
          <Link href="/products" className="link-u">Collection</Link>
          <span aria-hidden>/</span>
          <Link href={`/brands/${p.brandSlug}`} className="link-u">{p.brandName}</Link>
          <span aria-hidden>/</span>
          <span aria-current="page" className="text-charcoal">{p.name}</span>
        </nav>

        <ProductShowcase
          product={{
            name: p.name,
            brandName: p.brandName,
            reference: p.reference,
            price: p.price,
            soldOut: p.soldOut,
            availability: p.availability,
            images: p.images,
            colors: p.colors,
            colorImages: p.colorImages,
            model3d: p.model3d,
            description: p.description,
          }}
          colorOptions={colorOptions}
          productUrl={url}
          whatsappNumber={number}
          headerSlot={
            <>
              <Link href={`/brands/${p.brandSlug}`} className="eyebrow link-u text-burgundy">{p.brandName}</Link>
              <h1 className="display mt-3 break-words text-[clamp(2.2rem,5.2vw,4.5rem)] sm:mt-4">{p.name}</h1>
              {p.reference && <p className="eyebrow mt-4 text-stone">Ref. {p.reference}</p>}
              {p.categoryName && p.categorySlug && (
                <p className="mt-2 text-sm text-stone">
                  <Link href={`/products?category=${p.categorySlug}`} className="link-u">{p.categoryName}</Link>
                </p>
              )}
            </>
          }
          specsSlot={
            <>
              {p.soldOut && (
                <p className="mt-2 text-sm text-stone">This piece is currently sold out. You may still enquire about future availability.</p>
              )}

              {p.specifications.length > 0 && (
                <section className="mt-12" aria-labelledby="spec-h">
                  <h2 id="spec-h" className="eyebrow mb-4 text-stone">Specifications</h2>
                  <dl className="border-t border-charcoal/15">
                    {p.specifications.map((s, i) => (
                      <div key={i} className="grid grid-cols-2 gap-4 border-b border-charcoal/15 py-3 text-sm">
                        <dt className="text-stone">{s.label}</dt>
                        <dd className="break-words">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </>
          }
        />
      </div>

      {related.length > 0 && (
        <section className="container-x section-y border-t border-charcoal/15" aria-labelledby="rel-h">
          <h2 id="rel-h" className="display mb-10 text-4xl sm:mb-12 sm:text-5xl lg:text-6xl">
            Related <em className="text-burgundy">pieces</em>
          </h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {related.map((r) => (
              <li key={r.id} className="h-full">
                <ProductCard product={r} colorOptions={colorOptions} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
