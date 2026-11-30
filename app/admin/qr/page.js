import QRCode from 'qrcode';
import { getAllProductsAdmin, ensureProductCodes, getCategory } from '@/lib/catalog';
import siteConfig from '@/components/SiteConfig';
import PrintButton from './PrintButton';

// Printable QR labels for products (admin only — /admin/* is protected by
// proxy.js). Each label has a QR code that opens the product through its
// short link (royaledesigns.com.au/p/RD-0123), the code itself in words,
// the name and the price, so it works as a hang-tag, a shelf card or a
// sticker. Shows every published product by default; ?id=<product id>
// shows just one.
export const dynamic = 'force-dynamic';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.royaledesigns.com.au').replace(/\/+$/, '');

export const metadata = { title: 'Product QR labels', robots: { index: false } };

export default async function QrLabelsPage({ searchParams }) {
  const { id } = await searchParams;
  await ensureProductCodes();
  const all = await getAllProductsAdmin();
  const chosen = id
    ? all.filter((p) => p.id === id)
    : all.filter((p) => p.status === 'published');
  // Oldest code first, so printed sheets are in code order.
  const products = chosen.filter((p) => p.code).sort((a, b) => a.code.localeCompare(b.code));

  const labels = await Promise.all(
    products.map(async (p) => ({
      p,
      svg: await QRCode.toString(`${SITE_URL}/p/${p.code}`, {
        type: 'svg',
        margin: 1,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000', light: '#ffffff' },
      }),
    }))
  );

  return (
    <div className="qr-page mx-auto max-w-5xl px-4 py-8">
      <style>{`
        .qr-label svg { width: 100%; height: auto; display: block; }
        @page { size: A4; margin: 10mm; }
        @media print {
          .no-print { display: none !important; }
          .qr-page { padding: 0 !important; max-width: none !important; }
          .qr-grid { gap: 4mm !important; }
          .qr-label { break-inside: avoid; border-color: #999 !important; }
        }
      `}</style>

      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-forest-dark">Product QR labels</h1>
          <p className="text-sm text-forest/80 mt-1 max-w-xl">
            {labels.length} label{labels.length === 1 ? '' : 's'}. Each QR opens that piece on the website.
            Print on A4 at 100% (Actual size), then cut out the labels.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a href="/admin/products" className="text-xs uppercase tracking-widest text-forest hover:text-gold underline underline-offset-2">
            Back to products
          </a>
          <PrintButton />
        </div>
      </div>

      {labels.length === 0 ? (
        <p className="text-sm text-forest/80">No products with a code yet.</p>
      ) : (
        <div className="qr-grid grid grid-cols-2 sm:grid-cols-3 gap-4">
          {labels.map(({ p, svg }) => (
            <div key={p.id} className="qr-label border border-forest/30 bg-white p-3 text-center">
              <p className="text-[9px] uppercase tracking-[0.2em] text-forest-dark">{siteConfig.name}</p>
              <div className="mx-auto my-2 w-[85%]" dangerouslySetInnerHTML={{ __html: svg }} />
              <p className="font-serif text-lg text-forest-dark tracking-wide">{p.code}</p>
              <p className="text-[11px] leading-snug text-forest mt-1 line-clamp-2">{p.title}</p>
              <p className="text-[10px] uppercase tracking-widest text-forest/60 mt-1">
                {getCategory(p.category)?.label || ''}
                {p.price ? ` · A$${Number(p.price).toFixed(0)}` : ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
