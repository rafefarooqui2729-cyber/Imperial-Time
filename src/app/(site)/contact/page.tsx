import type { Metadata } from "next";
import WhatsAppEnquiry from "@/components/WhatsAppEnquiry";
import { Reveal } from "@/components/Motion";
import { buildWhatsappLink, getSiteSettings } from "@/lib/settings";
import { safeHttpsUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Imperial Time Luxe about a watch in the catalogue. Enquiries are handled personally via WhatsApp or email.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const whatsapp = buildWhatsappLink(
    settings.whatsappNumber,
    "Hello Imperial Time Luxe, I'd like to ask about a timepiece in the catalogue.",
  );
  const instagram = safeHttpsUrl(settings.instagramUrl);
  const facebook = safeHttpsUrl(settings.facebookUrl);

  return (
    <div className="pt-24 sm:pt-28 lg:pt-32">
      <header className="container-x grid gap-8 pb-10 md:grid-cols-12 md:items-end md:gap-x-8 sm:pb-14">
        <div className="md:col-span-8">
          <p className="eyebrow text-burgundy">Enquiries</p>
          <h1 className="display mt-3 text-[clamp(2.5rem,7.5vw,6.25rem)] sm:mt-4">
            Let&apos;s talk<br />about <em className="text-burgundy">time.</em>
          </h1>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-stone md:col-span-4">
          The quickest way to reach us is WhatsApp. Include the piece or reference you have in mind and we will reply personally.
        </p>
      </header>

      <section className="container-x section-y border-t border-charcoal/15">
        <div className="grid gap-12 md:grid-cols-12 md:gap-x-8 lg:gap-16">
          <Reveal className="md:col-span-7">
            <h2 className="display text-[clamp(2rem,3.6vw,3.25rem)]">Start a private enquiry</h2>
            <p className="mt-5 max-w-lg leading-relaxed text-ink/80">
              Messages open in WhatsApp with a short introduction already written. You can add the reference, budget or
              any question before sending. Opening the link does not place an order or take payment.
            </p>
            <WhatsAppEnquiry
              href={whatsapp}
              configured={!!settings.whatsappNumber}
              label="Message us on WhatsApp"
              className="mt-8 max-w-md"
            />

            <div className="mt-12 border-t border-charcoal/15 pt-8">
              <h3 className="eyebrow text-stone">What to include</h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink/80">
                <li>The product name or reference you are asking about.</li>
                <li>Any preference for condition, size or presentation.</li>
                <li>Your location, if delivery or collection is relevant.</li>
              </ul>
            </div>
          </Reveal>

          <Reveal className="md:col-span-4 md:col-start-9" delay={0.1}>
            <div className="bg-paper p-6 sm:p-8">
              <p className="eyebrow text-burgundy">Other ways to reach us</p>
              {settings.contactEmail ? (
                <div className="mt-6">
                  <p className="label">Email</p>
                  <a href={`mailto:${settings.contactEmail}`} className="link-u break-all text-lg">{settings.contactEmail}</a>
                </div>
              ) : (
                <p className="mt-6 text-sm leading-relaxed text-stone">
                  Email contact is not configured yet. WhatsApp is the best way to reach the business.
                </p>
              )}

              {(instagram || facebook) && (
                <div className="mt-8">
                  <p className="label">Social</p>
                  <ul className="mt-2 space-y-2 text-sm">
                    {instagram && (
                      <li><a href={instagram} target="_blank" rel="noopener noreferrer" className="link-u">Instagram</a></li>
                    )}
                    {facebook && (
                      <li><a href={facebook} target="_blank" rel="noopener noreferrer" className="link-u">Facebook</a></li>
                    )}
                  </ul>
                </div>
              )}

              <div className="mt-8 border-t border-charcoal/15 pt-6 text-xs leading-relaxed text-stone">
                <p>
                  We do not collect card details or process payments on this website. Price and availability are confirmed
                  in conversation before any arrangement is made.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
