import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource/lilita-one";
import "@fontsource-variable/inter";
import "lenis/dist/lenis.css";
import "./globals.css";
import { site } from "@/lib/site";

const title = "Best Food Mirande | Burgers, Tacos, Kebab & Kefta Fait Maison";
const description =
  "Découvrez Best Food à Mirande : vos meilleurs Burgers, Tacos, Naan Kebab et Kefta fait maison. Qualité et quantité garanties, avec options végétariennes.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: site.name, locale: "fr_FR", type: "website", images: ["/img/burgers/1.webp"] },
  icons: {
    icon: [
      { url: "/favicon/favicon.ico", sizes: "48x48" },
      { url: "/favicon/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: "/favicon/apple-touch-icon.png",
  },
  manifest: "/favicon/site.webmanifest",
  verification: { google: "2L62qGO7DoTlxmjtlZDsTZonXPSNdPJATpAgTCKoESA" },
};

export const viewport: Viewport = { themeColor: "#140303" };

const schema = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: site.name,
  url: site.url,
  telephone: "+33956657405",
  image: `${site.url}/img/burgers/1.webp`,
  servesCuisine: ["Burger", "Kebab", "Tacos"],
  address: {
    "@type": "PostalAddress",
    streetAddress: "28 Rue Victor Hugo",
    postalCode: "32300",
    addressLocality: "Mirande",
    addressCountry: "FR",
  },
  openingHours: ["Mo-Su 11:00-14:30", "Mo-Su 17:30-22:00"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
        {/* Platform ordering widget: floating button, in-page checkout and cart badge. */}
        <Script
          src="https://restaurant.lcdigitale.fr/embed.js"
          data-restaurant="bestfoodkebab-com"
          data-label="Commander en ligne"
          data-color="#f2b705"
          data-position="right"
          data-mode="floating"
        />
      </body>
    </html>
  );
}
