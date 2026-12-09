import { notFound, redirect } from 'next/navigation';
import { getProductByCode } from '@/lib/catalog';

// Short link for a product code: royaledesigns.com.au/p/RD-0123 goes
// straight to that piece. This is what the printed QR codes point at (a
// short address makes a simpler, easier-to-scan QR) and what a customer can
// type if they only have the code. The product page itself stays the one
// real, indexable address — this just forwards to it.
export const revalidate = 3600;

export const metadata = {
  robots: { index: false, follow: true },
};

export default async function ProductCodeRedirect({ params }) {
  const { code } = await params;
  const product = await getProductByCode(decodeURIComponent(code));
  if (!product) notFound();
  redirect(`/product/${product.handle}`);
}
