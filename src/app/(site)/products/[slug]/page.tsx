import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductMedia from "@/components/ProductMedia";
import ProductCard from "@/components/ProductCard";
import { ColorChips } from "@/components/ColorSwatches";
import WhatsAppEnquiry from "@/components/WhatsAppEnquiry";
import { buildWhatsappLink, getSiteUrl, getWhatsappNumber } from "@/lib/settings";
import { CURRENCY, availabilityLabel, formatPrice, truncate } from "@/lib/utils";
import { colorName } from "@/lib/colors";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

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

export default async function ProductPage({ params }: Props) {
  if (process.env.DEMO_MODE === "true") notFound();

  const { slug } = await params;

  const { getProductBySlug, getRelatedProducts } =
    await import("@/lib/queries");

  const p = await getProductBySlug(slug);
  if (!p) notFound();

  const [related, number, site] = await Promise.all([
    getRelatedProducts(p, 4),
    getWhatsappNumber(),
    getSiteUrl(),
  ]);

  const url = `${site}/products/${p.slug}`;
  const message =
    `Hello Imperial Time Luxe, I am interested in the ${p.brandName} ${p.name}. Please share more details and availability.\n\n` +
    `Product: ${p.brandName} ${p.name}\n` +
    (p.reference ? `Reference: ${p.reference}\n` : "") +
    `Price: ${formatPrice(p.price)}\n` +
    `Availability: ${availabilityLabel(p)}\n` +
    `Link: ${url}`;
  const wa = buildWhatsappLink(number, message);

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
  if (p.colors.length) jsonLd.color = p.colors.map(colorName);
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

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <ProductMedia name={`${p.brandName} ${p.name}`} images={p.images} model3d={p.model3d} />
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <Link href={`/brands/${p.brandSlug}`} className="eyebrow link-u text-burgundy">{p.brandName}</Link>
              <h1 className="display mt-3 break-words text-[clamp(2.2rem,5.2vw,4.5rem)] sm:mt-4">{p.name}</h1>
              {p.reference && <p className="eyebrow mt-4 text-stone">Ref. {p.reference}</p>}
              {p.categoryName && p.categorySlug && (
                <p className="mt-2 text-sm text-stone">
                  <Link href={`/products?category=${p.categorySlug}`} className="link-u">{p.categoryName}</Link>
                </p>
              )}
              {p.colors.length > 0 && (
                <div className="mt-5">
                  <p className="eyebrow mb-2.5 text-stone">Available colours</p>
                  <ColorChips colors={p.colors} />
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3 border-y border-charcoal/15 py-6">
                <p className="serif text-4xl">{formatPrice(p.price)}</p>
                <p
                  className={`eyebrow px-3 py-2 ${
                    p.soldOut ? "bg-charcoal text-ivory" : "border border-burgundy text-burgundy"
                  }`}
                >
                  {availabilityLabel(p)}
                </p>
              </div>

              {p.description && (
                <div className="mt-8 space-y-4 leading-relaxed text-ink/85">
                  {p.description.split(/\n{2,}/).map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              )}

              <WhatsAppEnquiry
                key={wa}
                className="mt-8 sm:mt-10"
                href={wa}
                configured={!!number}
                label={p.soldOut ? "Ask about similar pieces" : "Enquire on WhatsApp"}
              />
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
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-x section-y border-t border-charcoal/15" aria-labelledby="rel-h">
          <h2 id="rel-h" className="display mb-10 text-4xl sm:mb-12 sm:text-5xl lg:text-6xl">
            Related <em className="text-burgundy">pieces</em>
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 md:grid-cols-4 lg:gap-x-8">
            {related.map((r) => (
              <li key={r.id}>
                <ProductCard product={r} sizes="(min-width: 1024px) 25vw, 50vw" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
