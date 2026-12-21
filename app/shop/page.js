import { getAllProducts } from '@/lib/catalog';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import { OCCASIONS } from '@/lib/occasions';

export const metadata = {
  // "Melbourne" keeps the local-search edge (see the category page's
  // CATEGORY_SEO comment for why); "Worldwide Shipping" is what's missing
  // for a USA/Canada/UK searcher — without it, the title alone gives them
  // no reason to think this site ships to them at all. (Was "Worldwide
  // Shipping" until 8 Dec 2026 — corrected, the shop doesn't ship worldwide.)
  title: 'Shop Indian & Pakistani Ethnic Wear Melbourne | Ships to UK, USA & Canada',
  description:
    'Browse the full collection from our Melbourne-based boutique — lehengas, gharara sets, anarkalis and suits, handcrafted to order and delivered to Australia, the USA, Canada, the UK, New Zealand and Europe.',
  alternates: { canonical: '/shop' },
};
// 5 minutes, not 30 seconds — every regeneration re-reads the catalog from
// the database, and the old 30-second interval across every page was
// enough regeneration traffic on its own to blow through the database's
// free monthly command quota in a single busy day.
export const revalidate = 3600;

export default async function ShopPage() {
  const products = await getAllProducts();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
      <h1 className="font-serif text-4xl text-forest-dark mb-2">Shop All</h1>
      <p className="text-forest/80 mb-4">
        {products.length} pieces, handcrafted to order. Browse by category from the Shop menu above, or by occasion:
      </p>
      <div className="flex flex-wrap gap-2 mb-10">
        {OCCASIONS.map((o) => (
          <Link
            key={o.slug}
            href={`/occasion/${o.slug}`}
            className="px-4 py-1.5 rounded-full text-xs uppercase tracking-wide border border-forest/20 text-forest-dark hover:bg-forest hover:text-cream transition-colors"
          >
            {o.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
        {products.map((p, i) => (
          // First row (up to 4 cards — covers the full first row on the
          // lg:grid-cols-4 layout and the first two rows at grid-cols-2 on
          // mobile) loads eagerly since one of these is this page's LCP
          // element; see ProductCard.js for why.
          <ProductCard key={p.handle} product={p} priority={i < 4} />
        ))}
      </div>
    </div>
  );
}
