import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="on-dark bg-charcoal text-ivory">
      <div className="container-x grid gap-10 py-14 sm:py-16 md:grid-cols-12 md:gap-x-8 lg:py-20">
        <div className="md:col-span-6">
          <p className="display text-4xl sm:text-6xl lg:text-7xl">
            Imperial <em className="text-gold">Time</em> Luxe
          </p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ivory/65">
            A private catalogue of exceptional timepieces. Every enquiry is answered personally on WhatsApp.
          </p>
        </div>
        <nav aria-label="Footer" className="md:col-span-3">
          <p className="eyebrow mb-4 text-ivory/55">Explore</p>
          <ul className="space-y-3 text-sm">
            <li><Link className="link-u" href="/products">The Collection</Link></li>
            <li><Link className="link-u" href="/brands">Brand Index</Link></li>
            <li><Link className="link-u" href="/products?availability=available">Available Now</Link></li>
            <li><Link className="link-u" href="/#enquiry">Private Enquiry</Link></li>
          </ul>
        </nav>
        <div className="md:col-span-3">
          <p className="eyebrow mb-4 text-ivory/55">Notice</p>
          <p className="text-sm leading-relaxed text-ivory/65">
            Opening WhatsApp does not confirm an order. Availability and price are confirmed in conversation with our team.
          </p>
        </div>
      </div>
      <div className="container-x flex flex-col justify-between gap-2 border-t border-ivory/10 py-6 text-xs text-ivory/60 sm:flex-row">
        <p>© {new Date().getFullYear()} Imperial Time Luxe. All rights reserved.</p>
        <p>Brand names are trademarks of their respective owners.</p>
      </div>
    </footer>
  );
}
