import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteDescription, siteName, siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl("/")),
  title: {
    default: "JaraGramNET | Your Trusted Digital Marketplace",
    template: "%s | JaraGramNET",
  },
  description: siteDescription,
  applicationName: siteName,
  alternates: { canonical: siteUrl("/") },
  openGraph: {
    type: "website",
    siteName,
    title: "JaraGramNET | Your Trusted Digital Marketplace",
    description: siteDescription,
    url: siteUrl("/"),
  },
  twitter: {
    card: "summary_large_image",
    title: "JaraGramNET | Your Trusted Digital Marketplace",
    description: siteDescription,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4A0015",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-NG">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                name: siteName,
                url: siteUrl("/"),
                email: "makanjuolausmanpelumi9@gmail.com",
                sameAs: [],
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: siteName,
                url: siteUrl("/"),
                description: siteDescription,
              },
            ]).replace(/</g, "\\u003c"),
          }}
        />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
