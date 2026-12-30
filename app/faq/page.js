import siteConfig from '@/components/SiteConfig';
import { SHIPPING_REGIONS } from '@/lib/shipping';

export const metadata = {
  title: 'FAQ',
  description: `Answers to common questions about ordering, sizing, customisation and delivery from ${siteConfig.name}.`,
  alternates: { canonical: '/faq' },
};

const faqs = [
  {
    q: 'Where are your pieces made?',
    a: `Every piece is thoughtfully customised for you, with ${siteConfig.name} based in ${siteConfig.location}.`,
  },
  {
    q: 'Do you have a shop in Melbourne I can visit?',
    a: `We're based in ${siteConfig.location} and happy to arrange a time for you to see and try pieces in person — message us on WhatsApp or send a note through our Contact page to book a viewing.`,
  },
  {
    q: 'Is there an Indian clothes shop in Tarneit or Melbourne?',
    a: `Yes — ${siteConfig.name} is an Indian and Pakistani clothing boutique based in ${siteConfig.location}. We offer bridal lehengas, gharara and sharara sets, anarkalis, Punjabi suits, jutti and jewellery, thoughtfully customised for you. Message us on WhatsApp to arrange a viewing.`,
  },
  {
    q: 'Is Royal Designs by Preet the same as Royale Designs by Preet?',
    a: `Yes. Many customers search for us as "Royal Designs by Preet" or "Royal Design by Preet" — it's the same business, ${siteConfig.name}, based in ${siteConfig.location}.`,
  },
  {
    q: 'Where can I buy Punjabi suits and bridal lehengas in Melbourne?',
    a: `You can browse our full collection of Punjabi suits, bridal lehengas, ghararas and sharara sets on this website, or visit us by appointment in ${siteConfig.location}. Every piece can be custom stitched to your measurements.`,
  },
  {
    q: "What's the difference between a lehenga, gharara and sharara?",
    a: 'A lehenga is a flared, floor-length skirt paired with a fitted blouse and dupatta — the classic bridal silhouette. A gharara is a pair of wide, flared pants that split at the knee, traditionally worn with a short kurta. A sharara is similar to a gharara but flares from the hip rather than the knee, giving a softer, more flowing drape. All three can be custom stitched to your measurements.',
  },
  {
    q: 'Do you ship internationally?',
    a: `We currently deliver to ${siteConfig.shipsTo.join(', ')} — ${siteConfig.onlineCheckout ? 'select your country at checkout to see shipping options' : `standard shipping is $${SHIPPING_REGIONS.AU.amount / 100} AUD within Australia, $${SHIPPING_REGIONS.NZ.amount / 100} AUD to New Zealand and $${SHIPPING_REGIONS.INTL.amount / 100} AUD to the USA, Canada, UK and Europe`}.`,
  },
  {
    q: 'What currency am I charged in?',
    a: 'All orders are charged in Australian Dollars (AUD). You can preview an estimated price in USD, GBP, CAD, EUR or NZD using the currency switcher, but the amount charged by your bank or card will be in AUD.',
  },
  {
    q: 'Can I get a piece custom made or altered?',
    a: 'Yes — choose "Custom" as your size on any product page, or visit our Custom Made For You page to start your order.',
  },
  {
    q: 'Do you do custom bridal lehengas for Melbourne weddings?',
    a: 'Yes — custom stitched bridal lehengas, ghararas and sharara sets are our specialty. Share your measurements, colour and fabric preferences through our Custom Made For You page and we’ll tailor your piece for your wedding date.',
  },
  {
    q: 'How long will my order take?',
    a: 'Every piece is made to order, so please allow processing time before dispatch. Once shipped, Australian orders typically arrive in 5–7 business days with Standard Shipping or 1–4 business days with Express Shipping, and other international orders in 6–9 business days with Standard Shipping or 3–6 business days with Express Shipping. Orders to the USA, Canada and the United Kingdom arrive in about 7–14 business days from ordering, making time included. Message us on WhatsApp for Express pricing and availability.',
  },
  {
    q: 'What is your returns policy?',
    a: 'All sales are final — we do not offer returns, exchanges, or refunds. Please check measurements and colours carefully before ordering. See our Shipping & Returns page for full details.',
  },
  {
    q: 'My order arrived damaged — what do I do?',
    a: 'Contact us with a full, uninterrupted video of the parcel being opened from a sealed state, along with photos of the damage. This unboxing video is required to process any damage claim.',
  },
  {
    q: 'Why does the colour look different to the photos?',
    a: 'Colours can appear slightly different in person due to lighting and the video/photo shooting process. This is expected with handcrafted fabrics and is not considered a fault.',
  },
];

// Lets Google show these questions directly in search results (an FAQ rich
// result) instead of just a plain link. See https://schema.org/FAQPage.
const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
};

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <h1 className="font-serif text-4xl text-forest-dark mb-10 text-center">Frequently Asked Questions</h1>
      <div className="space-y-8">
        {faqs.map((item) => (
          <div key={item.q} className="border-b border-forest/10 pb-6">
            <h2 className="font-serif text-xl text-forest-dark mb-2">{item.q}</h2>
            <p className="text-forest/80 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
