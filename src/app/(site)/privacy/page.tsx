import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/LegalPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Imperial Time Luxe handles personal information, cookies and enquiries.",
  alternates: { canonical: "/privacy" },
};

const sections: LegalSection[] = [
  {
    heading: "Who we are",
    body: (
      <p>
        Imperial Time Luxe operates this website as a luxury watch catalogue. This policy explains what information the
        website handles and how enquiries are managed. The business can be contacted through the{" "}
        <Link href="/contact" className="link-u text-burgundy">contact page</Link>.
      </p>
    ),
  },
  {
    heading: "Information you choose to share",
    body: (
      <>
        <p>
          The public catalogue does not require an account and does not collect payment details. When you choose to
          contact us — typically by opening a WhatsApp enquiry — you decide what to share, such as your name, telephone
          number and the watch you are asking about.
        </p>
        <p>
          That conversation takes place on WhatsApp and is subject to WhatsApp&apos;s own privacy terms. We use the
          information only to answer your enquiry and, where relevant, to discuss availability and next steps.
        </p>
      </>
    ),
  },
  {
    heading: "Cookies and local storage",
    body: (
      <>
        <p>
          The public website does not use advertising or analytics cookies. A small browser storage entry remembers
          whether the opening curtain has already been shown during your session, so it does not repeat on every page.
        </p>
        <p>
          The administrative area uses a single essential, HTTP-only session cookie for authorised staff. It contains a
          signed session token, expires automatically, and is not used for tracking visitors.
        </p>
      </>
    ),
  },
  {
    heading: "Technical information and logs",
    body: (
      <p>
        Like most websites, the hosting environment may process basic technical information needed to serve pages
        securely, such as request time, requested URL, browser type and network address. These records are used for
        security, reliability and troubleshooting, not for building advertising profiles.
      </p>
    ),
  },
  {
    heading: "How information is used",
    body: (
      <ul className="list-disc space-y-2 pl-5">
        <li>To respond to enquiries about catalogue pieces.</li>
        <li>To operate, protect and maintain the website and its administrative area.</li>
        <li>To comply with applicable legal obligations.</li>
      </ul>
    ),
  },
  {
    heading: "Sharing and retention",
    body: (
      <p>
        We do not sell personal information. Information is shared only with service providers needed to run the website
        or messaging channel, or where required by law. Enquiry conversations are kept only as long as needed to handle
        the enquiry and any resulting arrangement; technical logs are kept for a limited operational period.
      </p>
    ),
  },
  {
    heading: "Your choices",
    body: (
      <p>
        You may ask what enquiry information we hold about you, request correction, or ask us to delete it where no legal
        or operational reason requires us to keep it. Use the contact page to make a request. You can also stop an
        enquiry at any time simply by not continuing the conversation.
      </p>
    ),
  },
  {
    heading: "Changes to this policy",
    body: (
      <p>
        This policy may be updated to reflect changes in the website or applicable requirements. The date at the top of
        the page shows the latest revision.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy Policy"
      intro="A plain-language summary of what this website handles, what it does not collect, and how enquiries are treated."
      updated="10 December 2026"
      sections={sections}
    />
  );
}
