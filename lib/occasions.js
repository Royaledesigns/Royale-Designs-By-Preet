// "Shop by occasion" pages (/occasion/<slug>). Each one gathers the real
// pieces whose title or description mentions that occasion — so the pages
// fill themselves as new products are added with the listing helper, and
// never list anything that isn't actually in the shop.
//
// The copy is written for shoppers first (what to wear, how ordering works
// from overseas) — Google ranks genuinely useful pages, and treats thin
// near-copies of the same page as spam, which is why there is one page per
// occasion rather than one per country or city.

export const OCCASIONS = [
  {
    slug: 'bridal',
    label: 'Bridal',
    match: /\b(bridal|brides?|anand karaj|laavan|wedding day)\b/i,
    alsoCategories: ['bridal-wear-outfits'],
    title: 'Punjabi Bridal Outfits | Ships to UK, USA & Canada',
    description:
      'Bridal suits, lehengas and jewellery for your anand karaj, laavan and wedding day — custom made to your measurements in Melbourne and delivered to Australia, the USA, Canada, the UK, New Zealand and Europe.',
    heading: 'Bridal outfits',
    intro:
      'Red and maroon laavan da suits, bridal lehengas, and the kalire, choora and kundan sets that finish the look. Every bridal piece can be custom made to your measurements, and we confirm fabric, colour and timing with you on WhatsApp before you pay.',
    tips: [
      'Allow time: in Australia, New Zealand and Europe, making takes about 1–3 weeks before dispatch, plus 5–9 business days for delivery; orders to the USA, Canada and UK arrive within about 7–14 business days. Message us at least 6–8 weeks before the wedding if you can, so there is time for fittings and changes.',
      'Ordering from the UK, USA, Canada, New Zealand or Europe works the same way: choose your outfit, send your measurements on WhatsApp, and we ship it to your door.',
      'Want a different colour? Most bridal designs can be made in the shade you have in mind.',
    ],
  },
  {
    slug: 'mehndi',
    label: 'Mehndi & Haldi',
    match: /\b(mehndi|haldi)\b/i,
    title: 'Mehndi & Haldi Outfits | Ships to UK, USA & Canada',
    description:
      'Bright ghararas, shararas, suits and mirror-work dupattas for mehndi and haldi — custom made in Melbourne and delivered to Australia, the USA, Canada, the UK, New Zealand and Europe.',
    heading: 'Mehndi & haldi outfits',
    intro:
      'Mustard, orange, green and pink: joyful colours, flowing ghararas and our most-loved mirror-work dupattas, made for mehndi nights and haldi mornings. Every outfit can be custom made to your measurements.',
    tips: [
      'Ghararas and shararas are easy to sit and dance in, which is why they are a mehndi favourite.',
      'A plain anarkali with one of our heavy mirror dupattas is an easy way to stand out without a full heavy outfit.',
      'Not sure of your size? Message us on WhatsApp and we will help you measure.',
    ],
  },
  {
    slug: 'sangeet-jaggo',
    label: 'Sangeet & Jaggo',
    match: /\b(sangeets?|jaggo)\b/i,
    title: 'Sangeet & Jaggo Outfits | Ships to UK, USA & Canada',
    description:
      'Multicolour lehengas, heavy ghararas and embellished anarkalis made for sangeet and jaggo nights — custom made in Melbourne and delivered to Australia, the USA, Canada, the UK, New Zealand and Europe.',
    heading: 'Sangeet & jaggo outfits',
    intro:
      'Statement colour, sparkle and movement for a night of dancing: multicolour jaggo lehengas, heavily embellished ghararas and sequin anarkalis. Every piece can be custom made to your measurements.',
    tips: [
      'For jaggo, multicolour lehengas and ghararas photograph beautifully under evening lights.',
      'Planning matching outfits for sisters or a mother and daughter? Ask us on WhatsApp.',
      'Every piece is made to order (about 1–3 weeks before dispatch, or 7–14 business days door to door for the USA, Canada and UK), so order a few weeks ahead of the celebration.',
    ],
  },
  {
    slug: 'engagement-reception',
    label: 'Engagement & Reception',
    match: /\b(engagements?|receptions?|rokas?)\b/i,
    title: 'Engagement & Reception Outfits | Ships to UK, USA & Canada',
    description:
      'Elegant lehengas, shararas, ghararas and anarkalis for engagements, rokas and receptions — custom made in Melbourne and delivered to Australia, the USA, Canada, the UK, New Zealand and Europe.',
    heading: 'Engagement & reception outfits',
    intro:
      'Softer pastels, metallic golds and rich jewel tones, with fine embellishment for an evening look: lehengas, shararas, ghararas and anarkalis for engagements, rokas and receptions. Every piece can be custom made to your measurements.',
    tips: [
      'Pastel and golden beige pieces are a graceful choice for an engagement or roka.',
      'For a reception, deeper jewel tones and heavier embellishment carry beautifully into the evening.',
      'Prices are in Australian dollars; use the currency switcher to see an estimate in your own currency.',
    ],
  },
];

export function getOccasion(slug) {
  return OCCASIONS.find((o) => o.slug === slug) || null;
}

export function productsForOccasion(occasion, products) {
  return products.filter(
    (p) =>
      (occasion.alsoCategories || []).includes(p.category) ||
      occasion.match.test(`${p.title || ''} ${p.description || ''}`)
  );
}
