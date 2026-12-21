import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllProducts } from '@/lib/catalog';
import { OCCASIONS, getOccasion, productsForOccasion } from '@/lib/occasions';
import ProductCard from '@/components/ProductCard';
import siteConfig from '@/components/SiteConfig';

// "Shop by occasion" pages — see lib/occasions.js. Cached like the category
// pages (1 hour; admin edits refresh them immediately via revalidatePath).
export const revalidate = 3600;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const occasion = getOccasion(slug);
  if (!occasion) return { title: 'Shop by occasion' };
  return {
    title: occasion.title,
    description: occasion.description,
    alternates: { canonical: `/occasion/${occasion.slug}` },
  };
}

export default async function OccasionPage({ params }) {
  const { slug } = await params;
  const occasion = getOccasion(slug);
  if (!occasion) notFound();
  const items = productsForOccasion(occasion, await getAllProducts());

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
      <p className="text-[11px] uppercase tracking-widest text-gold-dark mb-2">Shop by occasion</p>
      <h1 className="font-serif text-4xl text-forest-dark mb-2">{occasion.heading}</h1>
      <p className="text-forest/80 mb-3">
        {items.length} piece{items.length === 1 ? '' : 's'}
      </p>
      <p className="text-forest/80 max-w-3xl mb-5 leading-relaxed">{occasion.intro}</p>
      <ul className="text-forest/80 max-w-3xl mb-8 leading-relaxed list-disc pl-5 space-y-1.5">
        {occasion.tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
      <p className="text-forest/80 max-w-3xl mb-8 text-sm">
        Based in {siteConfig.location}, delivering to {siteConfig.shipsTo.join(', ')}. See{' '}
        <Link href="/shipping-returns" className="underline hover:text-gold">
          shipping and returns
        </Link>{' '}
        for costs and times.
      </p>

      <div className="flex flex-wrap gap-2 mb-10">
        {OCCASIONS.map((o) => (
          <Link
            key={o.slug}
            href={`/occasion/${o.slug}`}
            className={`px-4 py-1.5 rounded-full text-xs uppercase tracking-wide transition-colors ${
              o.slug === occasion.slug
                ? 'bg-forest text-cream'
                : 'border border-forest/20 text-forest-dark hover:bg-forest hover:text-cream'
            }`}
          >
            {o.label}
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="text-forest/80">New pieces for this occasion are coming soon — message us on WhatsApp.</p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {items.map((p, i) => (
            <ProductCard key={p.handle} product={p} priority={i < 4} />
          ))}
        </div>
      )}
    </div>
  );
}
