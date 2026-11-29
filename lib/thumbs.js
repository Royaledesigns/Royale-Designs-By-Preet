// Small "grid thumbnail" copies of product photos, used only on the shop,
// category, homepage and related-product grids — never on a product's own
// page, Google structured data (JSON-LD), social previews or the sitemap,
// which all keep using the full-size photo exactly as before.
//
// Why: next.config.js turns Next's image optimizer off (Vercel's free-plan
// quota once broke a photo), so every grid card used to download the full
// 1200x1600 photo even though it's shown ~290px wide. A 640px-wide WebP is
// roughly a fifth of the bytes and looks identical at that size. Cloudflare
// Web Analytics showed /shop as the page with slow ("yellow/red") loads.
//
// A thumbnail lives at a key derived from the original's:
//   products/<name>.jpg  ->  thumbs/<name>.webp
// so nothing extra is stored on the product record. It's only USED once the
// one-time "Make shop photos lighter" backfill (admin → Products) has
// finished creating thumbnails for every existing photo and flipped the
// "thumbs-ready" flag below — until then the grids keep showing the
// original photos, so nothing can ever point at a thumbnail that isn't
// there yet.
import { cache } from 'react';
import { kv, isKvConfigured } from './kv';

export const THUMBS_READY_KEY = 'thumbs-ready';
export const THUMB_WIDTH = 640;
export const THUMB_QUALITY = 78;

function publicBase() {
  return (process.env.R2_PUBLIC_URL || '').replace(/\/+$/, '');
}

// "products/<name>.<ext>" key for one of our own stored photos, or null for
// anything else (an Instagram CDN URL, an external URL, a custom-order
// reference photo, etc.).
function productKeyFromUrl(url) {
  const base = publicBase();
  if (!base || typeof url !== 'string' || !url.startsWith(`${base}/products/`)) return null;
  return url.slice(base.length + 1).split('?')[0];
}

export function thumbKeyFor(url) {
  const key = productKeyFromUrl(url);
  if (!key) return null;
  return `thumbs/${key.slice('products/'.length).replace(/\.[a-z0-9]+$/i, '')}.webp`;
}

export function thumbUrlFor(url) {
  const key = thumbKeyFor(url);
  return key ? `${publicBase()}/${key}` : null;
}

// One read per page build (React's cache() dedupes it across every card on
// the page). Any problem reading it just means "not ready" — i.e. keep
// showing the original photos.
export const getThumbsReady = cache(async () => {
  try {
    if (!isKvConfigured()) return false;
    return Boolean(await kv.get(THUMBS_READY_KEY));
  } catch {
    return false;
  }
});
