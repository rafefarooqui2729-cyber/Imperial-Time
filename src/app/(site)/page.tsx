import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Hero3D from "@/components/three/Hero3D";
import { HeroIntro, Parallax, Reveal } from "@/components/Motion";
import ProductCard from "@/components/ProductCard";

import { buildWhatsappLink, getWhatsappNumber } from "@/lib/settings";
import { formatPrice, imageSrcSet } from "@/lib/utils";
import WhatsAppEnquiry from "@/components/WhatsAppEnquiry";

export const dynamic = "force-dynamic";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const isDemoMode = process.env.DEMO_MODE === "true";

  const dataPromise = isDemoMode
    ? Promise.resolve({
        featured: [],
        brands: [],
        totals: { total: 0 },
      })
    : (async () => {
        const { getFeaturedProducts, listBrands, listProducts } =
          await import("@/lib/queries");

        const [featured, brands, totals] = await Promise.all([
          getFeaturedProducts(6),
          listBrands(),
          listProducts({ pageSize: 1 }),
        ]);

        return { featured, brands, totals };
      })();

  const [{ featured, brands, totals }, number] = await Promise.all([
    dataPromise,
    getWhatsappNumber(),
  ]);
  // The spotlight is a fourth, distinct piece; never repeat one already shown above.
  const spotlight = featured[3];
  const enquiry = buildWhatsappLink(
    number,
    "Hello, I'd like to make a private enquiry about the Imperial Time Luxe collection.",
  );
  const listedBrands = brands.filter((b) => b.productCount > 0).length || brands.length;

  return (
    <>
      {/* HERO — monumental 3D watch dial backdrop with layered foreground editorial copy */}
      <section id="hero-section" className="on-dark relative isolate flex min-h-[100svh] items-end overflow-hidden bg-[radial-gradient(ellipse_at_50%_30%,#4a1621_0%,#1b1a19_68%)] text-ivory md:min-h-[min(94svh,56rem)] md:items-center md:bg-[radial-gradient(ellipse_at_68%_44%,#4a1621_0%,#1b1a19_68%)]">
        {/* Background 3D watch canvas layer */}
        <div className="absolute inset-0 z-0">
          <Hero3D />
        </div>

        {/* Directional atmospheric scrims for depth & foreground legibility.
            Mobile keeps the watch zone clean and only deepens toward the copy;
            desktop retains the side-weighted scrim behind the editorial column. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,rgba(27,26,25,0.50)_0%,rgba(27,26,25,0.14)_12%,rgba(27,26,25,0.02)_30%,rgba(27,26,25,0.10)_44%,rgba(27,26,25,0.34)_54%,rgba(27,26,25,0.72)_66%,rgba(27,26,25,0.92)_80%,rgba(27,26,25,0.98)_100%)] md:bg-[linear-gradient(90deg,rgba(27,26,25,0.92)_0%,rgba(27,26,25,0.78)_34%,rgba(27,26,25,0.28)_52%,rgba(27,26,25,0.0)_70%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden h-24 bg-gradient-to-t from-charcoal/65 to-transparent md:block"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden h-28 bg-gradient-to-b from-charcoal/55 to-transparent md:block"
        />

        {/* Foreground editorial typography & actions. The mobile top padding is
            a reserved media zone: it guarantees the 3D watch has its own space
            above the copy on short phones, while desktop keeps its centred column. */}
        <div className="container-x relative z-20 pb-8 pt-[calc(4.5rem+13rem)] sm:pb-12 sm:pt-28 md:py-28 lg:py-32">
          <div data-hero-copy>
            <HeroIntro className="max-w-xl lg:max-w-2xl">
              <div data-hero>
                <p className="eyebrow mb-3 text-[#c9ab73] drop-shadow-[0_1px_10px_rgba(0,0,0,0.65)] sm:mb-5">The Horological Gallery — N°01</p>
                <h1 className="display text-[clamp(2.6rem,11.5vw,3.6rem)] uppercase leading-[0.92] text-ivory drop-shadow-[0_2px_24px_rgba(0,0,0,0.45)] sm:text-[clamp(3.75rem,8vw,4.9rem)] md:text-[clamp(4rem,6.6vw,5.75rem)] xl:text-[clamp(4.75rem,5.8vw,6.75rem)]">
                  <span className="block">Time.</span>
                  <span className="block pl-5 italic text-ivory/95 sm:pl-9 lg:pl-12">Redefined.</span>
                </h1>
              </div>
              <div data-hero className="mt-4 sm:mt-6 md:mt-7 lg:mt-8">
                <p className="max-w-[26rem] text-[0.9rem] leading-[1.55] text-ivory/85 sm:text-base sm:leading-relaxed">
                  An exceptional collection of timepieces for those who appreciate precision, design, and timeless craftsmanship.
                </p>
                <div className="mt-5 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap sm:mt-7 sm:gap-4 lg:mt-8">
                  <Link href="/products" className="btn btn-solid">Explore collection</Link>
                  <a href="#enquiry" className="btn btn-line bg-charcoal/25 backdrop-blur-[2px]">Private enquiry</a>
                </div>
              </div>
            </HeroIntro>
          </div>
        </div>
      </section>

      {/* EDITORIAL INTRO */}
      <section className="section-y bg-ivory">
        <div className="container-x grid items-start gap-y-8 md:grid-cols-12 md:gap-x-8">
          <Reveal className="md:col-span-3">
            <p className="eyebrow pt-1 text-burgundy">01 — Introduction</p>
          </Reveal>
          <Reveal className="md:col-span-6">
            <p className="serif text-[clamp(1.65rem,3vw,2.9rem)] font-light leading-[1.16]">
              Precision is a discipline. Design is a <em className="text-burgundy">point of view</em>. We gather pieces where the two meet —
              and present them without noise.
            </p>
          </Reveal>
          <Reveal className="md:col-span-3" delay={0.1}>
            <dl className="grid max-w-sm grid-cols-2 gap-6 border-t border-charcoal/20 pt-5 md:max-w-none md:grid-cols-1 md:gap-6 md:border-l md:border-t-0 md:pl-6 md:pt-0">
              <div className="pb-1">
                <dt className="eyebrow text-stone">Pieces in catalogue</dt>
                <dd className="display mt-1.5 text-4xl leading-none sm:text-5xl">{String(totals.total).padStart(2, "0")}</dd>
              </div>
              <div className="pb-1">
                <dt className="eyebrow text-stone">Brands</dt>
                <dd className="display mt-1.5 text-4xl leading-none sm:text-5xl">{String(listedBrands).padStart(2, "0")}</dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </section>

      {/* FEATURED */}
      <section className="section-y bg-paper" aria-labelledby="featured-h">
        <div className="container-x">
          <Reveal className="mb-8 flex items-end justify-between gap-6 lg:mb-11">
            <h2 id="featured-h" className="display text-[clamp(2.25rem,4.4vw,3.75rem)]">
              Selected <em className="text-burgundy">pieces</em>
            </h2>
            <Link href="/products" className="link-u eyebrow shrink-0">View all →</Link>
          </Reveal>
          {featured.length === 0 ? (
            <p className="border-y border-charcoal/15 py-12 text-center text-stone">
              Featured pieces will appear here once they are selected in the admin dashboard.
            </p>
          ) : (
            <div className="grid gap-x-8 gap-y-12 md:grid-cols-12 lg:gap-y-14">
              {featured[0] && (
                <Reveal className="md:col-span-6">
                  <ProductCard product={featured[0]} sizes="(min-width: 768px) 48vw, 100vw" ratio="aspect-[4/5]" priority />
                </Reveal>
              )}
              {featured[1] && (
                <Reveal className="md:col-span-5 md:col-start-8 md:mt-14" delay={0.1}>
                  <ProductCard product={featured[1]} sizes="(min-width: 768px) 40vw, 100vw" ratio="aspect-[3/4]" />
                </Reveal>
              )}
              {featured[2] && (
                <Reveal className="md:col-span-5 md:col-start-1">
                  <ProductCard product={featured[2]} sizes="(min-width: 768px) 40vw, 100vw" ratio="aspect-square" />
                </Reveal>
              )}
              <Reveal className="self-center md:col-span-5 md:col-start-8" delay={0.1}>
                <p className="serif text-[clamp(1.5rem,2.2vw,2rem)] italic leading-snug text-ink">
                  Every piece is presented with the detail it deserves — and answered personally.
                </p>
                <Link href="/products" className="btn btn-line mt-6">The full collection</Link>
              </Reveal>
            </div>
          )}
        </div>
      </section>

      {/* BRAND INDEX */}
      <section className="section-y bg-ivory" aria-labelledby="brands-h">
        <div className="container-x grid gap-8 md:grid-cols-12 md:gap-x-8">
          <Reveal className="md:col-span-4 lg:col-span-3">
            <p className="eyebrow text-burgundy">02 — Brand index</p>
            <h2 id="brands-h" className="display mt-3 text-[clamp(2.25rem,4.4vw,3.75rem)]">The Houses</h2>
          </Reveal>
          <div className="md:col-span-8 lg:col-span-9">
            {brands.length === 0 ? (
              <p className="text-stone">Brands will be listed here as they are added.</p>
            ) : (
              <ul className="border-t border-charcoal/20">
                {brands.map((b, i) => (
                  <li key={b.id} className="border-b border-charcoal/20">
                    <Link href={`/brands/${b.slug}`} className="group flex items-baseline gap-4 py-4 transition-all duration-500 hover:pl-3 hover:text-burgundy sm:gap-8 sm:py-5">
                      <span className="eyebrow w-8 shrink-0 text-stone">{String(i + 1).padStart(2, "0")}</span>
                      <span className="serif flex-1 text-[clamp(1.85rem,4.4vw,3.6rem)] font-light leading-none">{b.name}</span>
                      <span className="eyebrow hidden text-stone sm:inline">{b.productCount} {b.productCount === 1 ? "piece" : "pieces"}</span>
                      <ArrowUpRight className="shrink-0 opacity-30 transition-opacity group-hover:opacity-100" size={20} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* STORY */}
      <section id="story" className="section-y overflow-hidden bg-paper">
        <div className="container-x grid items-center gap-8 md:grid-cols-12 md:gap-x-8 lg:gap-12">
          <Reveal className="md:col-span-5">
            <Parallax className="aspect-[5/4] bg-bone md:aspect-[4/5]" amount={10}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/editorial.jpg" alt="A watchmaker assembling a mechanical movement (illustrative image)" loading="lazy" className="h-full w-full object-cover" />
            </Parallax>
          </Reveal>
          <div className="md:col-span-6 md:col-start-7">
            <Reveal>
              <p className="eyebrow text-burgundy">03 — Maison</p>
              <h2 className="display mt-3 text-[clamp(2.25rem,4.4vw,3.75rem)]">
                The patience <em>behind</em> every second.
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-5 max-w-lg leading-relaxed text-ink/80 sm:mt-6">
                A fine watch is the quiet result of thousands of small decisions — a finish, a proportion, a movement. Our catalogue is
                curated around that care, and every conversation about a piece happens directly with a person, not a checkout form.
              </p>
              <blockquote className="serif mt-7 border-l border-burgundy pl-5 text-xl italic text-burgundy sm:mt-8 sm:pl-6 sm:text-2xl">
                Ask about any piece. We reply personally on WhatsApp.
              </blockquote>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FEATURED COLLECTION SPOTLIGHT */}
      {spotlight && (
        <section className="on-dark section-y-tight bg-burgundy text-ivory" aria-labelledby="spot-h">
          <div className="container-x grid items-center gap-8 md:grid-cols-12 md:gap-x-8 lg:gap-12">
            <Reveal className="md:col-span-5 md:col-start-1">
              <p className="eyebrow text-[#d8bc8a]">04 — Featured collection</p>
              <h2 id="spot-h" className="display mt-3 text-[clamp(2.25rem,4.4vw,3.75rem)]">{spotlight.name}</h2>
              <p className="eyebrow mt-3 text-ivory/65">{spotlight.brandName}</p>
              {spotlight.description && (
                <p className="mt-5 max-w-md leading-relaxed text-ivory/80 sm:mt-6">
                  {spotlight.description.length > 220 ? spotlight.description.slice(0, 219).trimEnd() + "…" : spotlight.description}
                </p>
              )}
              <p className="serif mt-5 text-3xl sm:mt-6">{formatPrice(spotlight.price)}</p>
              <Link href={`/products/${spotlight.slug}`} className="btn btn-line mt-7 sm:mt-8">View this piece</Link>
            </Reveal>
            <Reveal className="md:col-span-6 md:col-start-7" delay={0.1}>
              <Link href={`/products/${spotlight.slug}`} className="img-zoom block aspect-[5/4] overflow-hidden bg-burgundy-deep" aria-label={`View ${spotlight.name}`}>
                {spotlight.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={spotlight.images[0]} srcSet={imageSrcSet(spotlight.images[0])} sizes="(min-width: 768px) 50vw, 100vw" alt={`${spotlight.brandName} ${spotlight.name}`} loading="lazy" className="h-full w-full object-cover" />
                ) : null}
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* PRIVATE ENQUIRY */}
      <section id="enquiry" className="on-dark section-y bg-charcoal text-ivory" aria-labelledby="enq-h">
        <div className="container-x grid gap-8 md:grid-cols-12 md:items-end md:gap-x-8">
          <Reveal className="md:col-span-7">
            <p className="eyebrow text-gold">{spotlight ? "05" : "04"} — Private enquiry</p>
            <h2 id="enq-h" className="display mt-3 text-[clamp(2.5rem,5.5vw,5rem)] leading-[0.95]">
              Looking for <em className="text-gold">something</em> specific?
            </h2>
          </Reveal>
          <Reveal className="md:col-span-5 md:col-start-8" delay={0.1}>
            <p className="mb-6 leading-relaxed text-ivory/75">
              Tell us the reference, the brand or simply the feeling you&apos;re after. We will reply personally with availability and details.
            </p>
            <WhatsAppEnquiry href={enquiry} configured={!!number} label="Start a private enquiry" />
          </Reveal>
        </div>
      </section>
    </>
  );
}
