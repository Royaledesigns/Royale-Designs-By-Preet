import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import { CartProvider } from '@/lib/cart-context';
import { CurrencyProvider } from '@/lib/currency-context';
import SiteChrome from '@/components/SiteChrome';
import GoogleTag from '@/components/GoogleTag';
import siteConfig from '@/components/SiteConfig';

// Every page's canonical URL, sitemap entries, and Open Graph/Twitter image
// URLs are resolved against this. If NEXT_PUBLIC_SITE_URL isn't already set
// in Vercel (Settings -> Environment Variables), set it to
// https://www.royaledesigns.com.au (the www version — the bare domain
// redirects to it, and search engines/social previews don't follow
// redirects reliably) so this always matches the live site exactly.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.royaledesigns.com.au';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  // Every page below sets its own short title (e.g. "About", a product
  // name) and this template appends the brand name automatically — one
  // place to change it instead of editing every page.
  title: {
    default: `${siteConfig.name} | ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description:
    'Premium South Asian bridal & ethnic wear from our Melbourne-based boutique, thoughtfully customised for you and delivered to Australia, the USA, Canada, the United Kingdom, New Zealand and Europe.',
  // Fallback social-share preview (link unfurls on Instagram, WhatsApp,
  // iMessage, Facebook, etc). Pages like the product page set their own
  // more specific image; everything else — home, about, contact — uses
  // this one automatically.
  openGraph: {
    siteName: siteConfig.name,
    type: 'website',
    locale: 'en_AU',
    images: [{ url: '/images/hero-collage.jpg', width: 2560, height: 1440, alt: siteConfig.name }],
  },
  twitter: {
    card: 'summary_large_image',
  },
};

// ClothingStore is a schema.org subtype of LocalBusiness — it carries
// everything Organization did, plus the address/phone/area-served fields
// that help Google tie this site to the "Royale Designs" Google Business
// Profile (Tarneit, 4.9★) for Maps and local-pack results. Deliberately
// suburb-level only (no street address/postcode) to match what's already
// public on the Contact page — the exact street address lives only on the
// Google Business Profile itself, which the owner manages separately.
const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ClothingStore',
  name: siteConfig.name,
  // How customers commonly type the name into Google (most drop the final
  // "e") — tells search engines these all mean this one business.
  alternateName: ['Royal Designs by Preet', 'Royal Design by Preet', 'Royale Designs'],
  url: SITE_URL,
  // No dedicated square logo file exists yet (the hero image is a photo
  // collage, not a wordmark/icon) — add a `logo` field here once you have
  // one; Google uses it for brand knowledge panels.
  sameAs: Object.values(siteConfig.social),
  telephone: siteConfig.phone,
  email: siteConfig.email,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Tarneit',
    addressRegion: 'VIC',
    addressCountry: 'AU',
  },
  areaServed: siteConfig.shipsTo,
  priceRange: '$$',
  // No aggregateRating/review here on purpose: these would be copied from
  // the Google Business Profile, and Google's review-snippet rules say
  // ratings must be collected on this site and not copied from other sites
  // (self-serving business reviews are ineligible). The real stars already
  // show on the Google Business Profile itself.
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Poppins:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body className="font-sans text-forest-dark antialiased">
        <CurrencyProvider>
          <CartProvider>
            <SiteChrome>{children}</SiteChrome>
          </CartProvider>
        </CurrencyProvider>
        {/* Free, built into the Vercel plan already in use — shows visitor
            counts, page views, referrers and countries under the project's
            Analytics tab. No separate account/sign-up needed. */}
        <Analytics />
        {/* Google Analytics / Google Ads tag — does nothing until its IDs are
            set in Vercel (see components/GoogleTag.js). */}
        <GoogleTag />
        {/* Cloudflare Web Analytics — free, unlimited (no monthly event cap,
            unlike Vercel Analytics' Hobby-plan quota). Added as a plain
            manual snippet rather than turning on Cloudflare's proxy for the
            domain (DNS stays "DNS only"/grey-cloud — see lib/blob.js's file
            header for why that's deliberate), so this has zero effect on
            how the site is served or crawled; it's just a deferred
            client-side beacon, same as Vercel's <Analytics /> above. Site
            registered under Cloudflare dashboard -> Web Analytics. */}
        <script
          type="module"
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "71539d60f19e4aa4a297896146d18818"}'
        />
      </body>
    </html>
  );
}
