import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/300-italic.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource-variable/inter";
import "./globals.css";
import SiteLoader from "@/components/loading/SiteLoader";
import { SITE_NAME } from "@/lib/utils";
import { getSiteUrl } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  return {
  metadataBase: new URL(await getSiteUrl()),
  title: {
    default: `${SITE_NAME} — Luxury Watch Catalogue`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    "An exceptional collection of timepieces for those who appreciate precision, design, and timeless craftsmanship. Enquire and order via WhatsApp.",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Luxury Watch Catalogue`,
    description: "An exceptional collection of timepieces. Enquire and order via WhatsApp.",
    images: ["/images/hero-poster.jpg"],
  },
  twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#f4eee2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        {/* Runs before the loader is parsed: a returning visitor never sees the
            server-rendered curtain flash before hydration can remove it. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("itl:site-loader-shown")==="1")document.documentElement.dataset.loaderSeen="1"}catch(e){}`,
          }}
        />
        <SiteLoader />
        {children}
      </body>
    </html>
  );
}
