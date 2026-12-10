import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/LegalPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms for using the Imperial Time Luxe watch catalogue and making an enquiry.",
  alternates: { canonical: "/terms" },
};

const sections: LegalSection[] = [
  {
    heading: "About these terms",
    body: (
      <p>
        These terms apply to your use of the Imperial Time Luxe website and catalogue. By browsing the site you agree to
        use it lawfully and not to interfere with its operation or security. If you do not agree, please stop using the
        site.
      </p>
    ),
  },
  {
    heading: "A catalogue, not an offer",
    body: (
      <p>
        Listings describe pieces we are able to discuss. They are an invitation to enquire, not a binding offer to sell.
        Availability, condition, specification and price are confirmed in conversation. We may correct errors, update
        listings, or withdraw a piece at any time.
      </p>
    ),
  },
  {
    heading: "No online payments",
    body: (
      <p>
        This website does not provide a checkout, cart, or online payment facility, and it does not collect card or
        banking details. Any payment or delivery arrangement, where relevant, is agreed separately between the parties.
        Never send payment details through this website.
      </p>
    ),
  },
  {
    heading: "Enquiries and WhatsApp",
    body: (
      <p>
        Product links open WhatsApp with a pre-written message for your convenience. Opening that link, or sending a
        message, does not reserve a piece or create a contract. Conversations on WhatsApp are also subject to
        WhatsApp&apos;s own terms.
      </p>
    ),
  },
  {
    heading: "Photography, 3D and specifications",
    body: (
      <p>
        We aim to present pieces accurately. Screen settings can affect colour, and some images or 3D models may be
        illustrative studio material rather than an exact photograph of the individual piece. Where this is the case, it
        is labelled. Specifications are provided in good faith; please confirm any detail that is material to your
        enquiry.
      </p>
    ),
  },
  {
    heading: "Intellectual property",
    body: (
      <p>
        The site design, text and original photography are protected by applicable intellectual property laws. Brand
        names, logos and model names are the trademarks of their respective owners and are used only to identify the
        pieces being discussed. Nothing on this site grants a licence to use those marks.
      </p>
    ),
  },
  {
    heading: "Availability of the website",
    body: (
      <p>
        We aim to keep the catalogue available and accurate, but the site may be interrupted for maintenance, hosting or
        security reasons. To the extent permitted by law, we are not liable for indirect or consequential loss arising
        from use of the website. Nothing in these terms excludes liability that cannot lawfully be excluded.
      </p>
    ),
  },
  {
    heading: "Contact and changes",
    body: (
      <p>
        Questions about these terms can be sent through the{" "}
        <Link href="/contact" className="link-u text-burgundy">contact page</Link>. We may update these terms as the
        catalogue or website changes; the date above shows the latest revision.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms & Conditions"
      intro="The basis on which this catalogue is published, enquiries are handled, and the website may be used."
      updated="10 December 2026"
      sections={sections}
    />
  );
}
