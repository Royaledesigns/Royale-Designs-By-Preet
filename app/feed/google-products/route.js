import { getAllProducts, getCategory } from '@/lib/catalog';
import siteConfig from '@/components/SiteConfig';
import { createHash } from 'crypto';
import { productColour } from '@/lib/colour';

// Product list for Google Merchant Center (free listings). Merchant Center
// is pointed at this URL once ("Add products" -> "Add multiple products" ->
// scheduled fetch) and then re-reads it on its own every day, so new
// pieces, price changes and sold-out status reach Google without anyone
// uploading anything. Built from the same catalog as the shop and sitemap,
// so published products only — drafts never appear.
//
// Matches the product pages' own structured data: same link, same price,
// same availability, and the same shortened id (`buildSku` below is a copy
// of the one in app/product/[handle]/page.js — keep the two in step) so
// Google treats the list and the page as the same product, not two.
//
// Shipping and returns aren't repeated per product here: they're set once in
// Merchant Center (Delivery and returns) and in each page's structured data.
export const runtime = 'nodejs';
export const revalidate = 600;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.royaledesigns.com.au';

function buildSku(handle) {
  if (handle.length <= 50) return handle;
  const hash = createHash('md5').update(handle).digest('hex').slice(0, 8);
  return `${handle.slice(0, 50 - hash.length - 1)}-${hash}`;
}

// Instagram-sourced captions end with the standing "only order through our
// official account" notice — not part of a product description.
function stripOrderingNotice(text) {
  if (!text) return '';
  const cut = text.search(/dear\s+customers?\b/i);
  const trimmed = cut === -1 ? text : text.slice(0, cut);
  return trimmed.replace(/[^\p{L}\p{N}]+$/u, '').trim();
}

function clip(text, max) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // Characters XML 1.0 doesn't allow at all would make Google reject the whole file.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '');
}

function tag(name, value) {
  return value === undefined || value === null || value === '' ? '' : `      <${name}>${esc(value)}</${name}>\n`;
}

// Google's own product category ids (numbers from Google's taxonomy).
function googleCategory(slug) {
  if (slug === 'jewellery') return '188'; // Apparel & Accessories > Jewelry
  if (slug === 'heels-punjabi-jutti') return '187'; // Apparel & Accessories > Shoes
  if (slug === 'pakistani-mirror-dupattas') return '177'; // Clothing Accessories > Scarves & Shawls
  return '1604'; // Apparel & Accessories > Clothing
}

function buildItem(p) {
  const price = Number(p.price);
  if (!p.handle || !p.title || !Number.isFinite(price) || price <= 0) return '';
  if (typeof p.image !== 'string' || !/^https:\/\//.test(p.image)) return '';

  const category = getCategory(p.category);
  const brandLine = `Premium South Asian bridal & ethnic wear from ${siteConfig.name}, thoughtfully customised for you.`;
  const cleaned = stripOrderingNotice(p.description);
  const description = clip(cleaned && cleaned.length >= 40 ? cleaned : `${p.title}. ${cleaned ? `${cleaned}. ` : ''}${brandLine}`, 1500);

  const extras = (p.extraImages || [])
    .filter((u) => typeof u === 'string' && /^https:\/\//.test(u))
    .slice(0, 10); // Google accepts up to 10 extra photos per product.

  const isJewellery = p.category === 'jewellery';
  const isKids = p.category === 'kids-wear';

  let item = '    <item>\n';
  // From the id (which never changes), matching the product page's sku — so a
  // cleaned-up web address doesn't make Merchant Center see a new product.
  item += tag('g:id', buildSku(p.id || p.handle));
  item += tag('g:title', clip(p.title, 150));
  item += tag('g:description', description);
  item += tag('g:link', `${SITE_URL}/product/${p.handle}`);
  item += tag('g:image_link', p.image);
  for (const url of extras) item += tag('g:additional_image_link', url);
  item += tag('g:availability', p.soldOut ? 'out_of_stock' : 'in_stock');
  item += tag('g:price', `${price.toFixed(2)} AUD`);
  item += tag('g:brand', siteConfig.name);
  item += tag('g:condition', 'new');
  item += tag('g:identifier_exists', 'no');
  item += tag('g:google_product_category', googleCategory(p.category));
  item += tag('g:product_type', category?.label || 'Ethnic Wear');
  // Colour read from the title (or the product's own colour field) — Merchant
  // Center asks for it on clothing so shoppers filtering by colour find it.
  item += tag('g:color', clip(productColour(p), 100));
  if (!isJewellery) {
    item += tag('g:gender', isKids ? 'unisex' : 'female');
    item += tag('g:age_group', isKids ? 'kids' : 'adult');
  }
  item += '    </item>\n';
  return item;
}

export async function GET() {
  const products = await getAllProducts();
  const items = products.map(buildItem).join('');

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n' +
    '  <channel>\n' +
    `    <title>${esc(siteConfig.name)}</title>\n` +
    `    <link>${esc(SITE_URL)}</link>\n` +
    `    <description>${esc(siteConfig.name)} product list for Google Merchant Center</description>\n` +
    items +
    '  </channel>\n' +
    '</rss>\n';

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
    },
  });
}
