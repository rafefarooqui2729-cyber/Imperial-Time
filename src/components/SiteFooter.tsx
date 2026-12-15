import Link from "next/link";
import { buildWhatsappLink, getSiteSettings } from "@/lib/settings";
import { safeHttpsUrl } from "@/lib/utils";

export default async function SiteFooter() {
  const settings = await getSiteSettings();
  const instagram = safeHttpsUrl(settings.instagramUrl);
  const facebook = safeHttpsUrl(settings.facebookUrl);
  const whatsapp = buildWhatsappLink(
    settings.whatsappNumber,
    "Hello Imperial Time Luxe, I'd like to enquire about a timepiece.",
  );

  return (
    <footer className="on-dark bg-charcoal text-ivory">
      <div className="container-x grid gap-10 py-14 sm:py-16 md:grid-cols-12 md:gap-x-8 lg:py-20">
        <div className="md:col-span-5">
          <p className="display text-4xl sm:text-6xl lg:text-7xl">
            Imperial <em className="text-gold">Time</em> Luxe
          </p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ivory/65">
            A private catalogue of exceptional timepieces. Every enquiry is answered personally on WhatsApp.
          </p>
          <p className="mt-4 max-w-md text-xs leading-relaxed text-ivory/45">
            Opening WhatsApp does not confirm an order. Availability and price are confirmed in conversation with our team.
          </p>
        </div>
        <nav aria-label="Explore" className="md:col-span-2">
          <p className="eyebrow mb-4 text-ivory/55">Explore</p>
          <ul className="space-y-3 text-sm">
            <li><Link className="link-u" href="/products">The Collection</Link></li>
            <li><Link className="link-u" href="/brands">Brand Index</Link></li>
            <li><Link className="link-u" href="/products?availability=available">Available Now</Link></li>
            <li><Link className="link-u" href="/about">About</Link></li>
          </ul>
        </nav>
        <nav aria-label="Information" className="md:col-span-2">
          <p className="eyebrow mb-4 text-ivory/55">Information</p>
          <ul className="space-y-3 text-sm">
            <li><Link className="link-u" href="/contact">Contact</Link></li>
            <li><Link className="link-u" href="/privacy">Privacy Policy</Link></li>
            <li><Link className="link-u" href="/terms">Terms &amp; Conditions</Link></li>
            <li><Link className="link-u" href="/#enquiry">Private Enquiry</Link></li>
            <li><Link className="link-u" href="/admin/login">Admin Login</Link></li>
          </ul>
        </nav>
        <div className="md:col-span-3">
          <p className="eyebrow mb-4 text-ivory/55">Enquiries</p>
          <ul className="space-y-3 text-sm">
            <li>
              <a className="link-u" href={whatsapp} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </li>
            {settings.contactEmail && (
              <li>
                <a className="link-u break-all" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>
              </li>
            )}
            {instagram && (
              <li>
                <a className="link-u" href={instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
              </li>
            )}
            {facebook && (
              <li>
                <a className="link-u" href={facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="container-x flex flex-col justify-between gap-x-6 gap-y-2 border-t border-ivory/10 py-6 text-xs text-ivory/60 md:flex-row md:flex-wrap md:items-center">
        <p>© {new Date().getFullYear()} Imperial Time Luxe. All rights reserved.</p>
        <p>
          Developed by{" "}
          <a
            href="https://rafefarooqui.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="link-u text-ivory/85 transition-colors hover:text-gold"
          >
            Abdul Rafe Farooqui
          </a>
        </p>
        <p>Brand names are trademarks of their respective owners.</p>
      </div>
    </footer>
  );
}
