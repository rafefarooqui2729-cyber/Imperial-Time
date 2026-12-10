import type { Metadata } from "next";
import Link from "next/link";
import { Parallax, Reveal } from "@/components/Motion";
import { SITE_NAME } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn how Imperial Time Luxe curates its luxury watch catalogue and handles private enquiries personally.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="pt-24 sm:pt-28 lg:pt-32">
      <header className="container-x grid gap-8 pb-12 md:grid-cols-12 md:items-end md:gap-x-8 sm:pb-16">
        <div className="md:col-span-8">
          <p className="eyebrow text-burgundy">The Maison</p>
          <h1 className="display mt-3 text-[clamp(2.5rem,7.5vw,6.25rem)] sm:mt-4">
            A quieter way<br />to <em className="text-burgundy">collect.</em>
          </h1>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-stone md:col-span-4">
          {SITE_NAME} is a private catalogue of exceptional timepieces, presented with care and answered personally.
        </p>
      </header>

      <section className="container-x section-y border-t border-charcoal/15">
        <div className="grid gap-10 md:grid-cols-12 md:gap-x-8 lg:gap-14">
          <Reveal className="md:col-span-5">
            <Parallax className="aspect-[5/4] bg-bone md:aspect-[4/5]" amount={10}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/editorial.jpg"
                alt="A watchmaker working on a mechanical movement (illustrative image)"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </Parallax>
          </Reveal>
          <div className="md:col-span-6 md:col-start-7">
            <Reveal>
              <p className="eyebrow text-burgundy">Our approach</p>
              <h2 className="display mt-3 text-[clamp(2rem,3.6vw,3.25rem)]">
                Curated, not <em>crowded.</em>
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="mt-6 space-y-5 leading-relaxed text-ink/80">
                <p>
                  A watch is a small object with a long memory. We present each piece with clear photography, honest
                  specifications and enough room for the design to speak for itself.
                </p>
                <p>
                  Our catalogue is deliberately selective. Where a piece is rare, unavailable, or offered on request, the
                  listing says so. Prices and availability are always confirmed in conversation before anything proceeds.
                </p>
                <p>
                  There is no checkout and no online payment on this website. Every enquiry begins with a message — usually
                  on WhatsApp — and is handled by a person who can answer questions about the specific piece.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/products" className="btn btn-solid">Explore the collection</Link>
                <Link href="/contact" className="btn btn-line">Contact us</Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="on-dark section-y bg-charcoal text-ivory">
        <div className="container-x grid gap-10 md:grid-cols-12 md:gap-x-8">
          <Reveal className="md:col-span-4">
            <p className="eyebrow text-gold">What to expect</p>
            <h2 className="display mt-3 text-[clamp(2rem,4vw,3.5rem)]">Before you enquire.</h2>
          </Reveal>
          <div className="grid gap-8 sm:grid-cols-2 md:col-span-7 md:col-start-6">
            {[
              ["A considered catalogue", "Every listing is managed directly in our own system, not imported from a marketplace feed."],
              ["Personal answers", "Questions about condition, references and availability are answered in conversation, not by a template."],
              ["No online payment", "Nothing is charged through this website. Payment and delivery, where relevant, are agreed separately."],
              ["Honest presentation", "3D or studio material is labelled as illustrative and never presented as an exact product photograph."],
            ].map(([title, body], i) => (
              <Reveal key={title} delay={i * 0.05}>
                <p className="eyebrow text-ivory/45">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="serif mt-2 text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory/70">{body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x section-y text-center">
        <Reveal>
          <p className="eyebrow text-burgundy">Private enquiry</p>
          <h2 className="display mx-auto mt-3 max-w-2xl text-[clamp(2rem,4vw,3.5rem)]">
            Tell us what you are <em>looking for.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-stone">
            A reference, a brand, or simply a style — we will reply with what we can offer.
          </p>
          <Link href="/#enquiry" className="btn btn-solid mt-8">Start an enquiry</Link>
        </Reveal>
      </section>
    </div>
  );
}
