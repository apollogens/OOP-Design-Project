import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart/cart-provider";
import { SiteHeader } from "@/components/site-header/site-header";
import "@fontsource-variable/bodoni-moda/standard-italic.css";
import "@fontsource-variable/manrope";
import "@fontsource-variable/oswald";
import "./globals.css";

const siteOrigin =
  !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production"
    ? process.env.OOP_SITE_ORIGIN
    : undefined;
const title = "OOP. — Objects of Protest";
const description =
  "An interactive, conceptual storefront for design objects with character.";

export const metadata: Metadata = {
  title,
  description,
  metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
  robots: { index: Boolean(siteOrigin), follow: Boolean(siteOrigin) },
  openGraph: {
    title,
    description,
    siteName: "Objects of Protest",
    type: "website",
    locale: "en_US",
    images: siteOrigin
      ? [
          {
            url: "/social-preview.jpg",
            width: 1200,
            height: 630,
            alt: "Objects of Protest homepage with a chrome vase and red anthurium",
          },
        ]
      : undefined,
  },
  twitter: { card: siteOrigin ? "summary_large_image" : "summary" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <SiteHeader />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
