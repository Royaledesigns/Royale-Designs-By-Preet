import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { kv, isKvConfigured } from '@/lib/kv';
import { getAllProductsAdmin } from '@/lib/catalog';

// Gives products with messy web addresses a clean one built from their
// title, e.g.
//   /product/tarneit-melbourne-australia-dear-customers-we-accept-orders-only-thr-2
//   → /product/sage-floral-embroidered-suit
// Many addresses were made from Instagram captions (the ordering notice,
// "stunning…", "presenting…") before titles were tidied up in Dec 2026.
//
// Safe by design:
//  - Only the `handle` (web address) changes. The id, code, price, photos
//    and everything else stay the same, and Google Merchant Center keeps
//    seeing the same product (its id comes from the product id).
//  - The old address is kept in `oldHandles`, and the product page
//    permanently redirects it to the new one, so old links still work.
//  - The whole catalogue is backed up first (90 days), like bulk updates.
//
//   GET                         → dry run: which products would change, to what
//   POST {}                     → applies; returns backupKey
//   POST { restoreFrom: key }   → use bulk-update-listings to restore
//
// Protected by proxy.js (/api/admin/:path*).
export const runtime = 'nodejs';

const CATALOG_KEY = 'products:catalog';
const BACKUP_PREFIX = `${CATALOG_KEY}:backup:`;
const BACKUP_SECONDS = 90 * 24 * 60 * 60;

// Words that only ever got into addresses from Instagram captions.
const JUNK = /tarneit|melbourne|australia|dear-customers?|we-accept|stunning|presenting|beautiful|awesome|new-piece|can-be-customis|customisation|for-your-special|perfect-for/;
const MAX_CLEAN_LENGTH = 55;

function slugify(text) {
  const slug = String(text || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  if (slug.length <= 70) return slug;
  // Cut long ones at a word boundary rather than mid-word.
  return slug.slice(0, 70).replace(/-[^-]*$/, '');
}

function isMessy(handle) {
  return JUNK.test(handle) || handle.length > MAX_CLEAN_LENGTH;
}

function plan(all) {
  // Every address in use or reserved (current, old, and ids) — a new one
  // must never clash with any of them.
  const taken = new Set();
  for (const p of all) {
    if (p.handle) taken.add(p.handle);
    if (p.id) taken.add(p.id);
    for (const h of p.oldHandles || []) taken.add(h);
  }
  const changes = [];
  for (const p of all) {
    if (p.status !== 'published' || !p.handle || !p.title) continue;
    if (!isMessy(p.handle)) continue;
    const base = slugify(p.title);
    if (!base || base === p.handle) continue;
    let candidate = base;
    let n = 2;
    while (taken.has(candidate)) candidate = `${base}-${n++}`;
    taken.add(candidate);
    changes.push({ id: p.id, code: p.code || '', from: p.handle, to: candidate });
  }
  return changes;
}

async function readCatalog() {
  await getAllProductsAdmin(); // runs any one-off migration first
  const all = await kv.get(CATALOG_KEY);
  return Array.isArray(all) ? all : null;
}

export async function GET() {
  if (!isKvConfigured()) return NextResponse.json({ error: 'Database not connected.' }, { status: 500 });
  const all = await readCatalog();
  if (!all) return NextResponse.json({ error: 'Could not read the catalogue.' }, { status: 500 });
  const changes = plan(all);
  return NextResponse.json({ count: changes.length, changes });
}

export async function POST() {
  if (!isKvConfigured()) return NextResponse.json({ error: 'Database not connected.' }, { status: 500 });
  const all = await readCatalog();
  if (!all) return NextResponse.json({ error: 'Could not read the catalogue.' }, { status: 500 });
  const changes = plan(all);
  if (changes.length === 0) return NextResponse.json({ ok: true, changed: 0 });

  const backupKey = `${BACKUP_PREFIX}${Date.now()}`;
  await kv.set(backupKey, all, { ex: BACKUP_SECONDS });

  const byId = new Map(changes.map((c) => [c.id, c]));
  const seen = new Set();
  const now = Date.now();
  const next = all.map((p) => {
    const c = byId.get(p.id);
    if (!c || seen.has(p.id) || p.handle !== c.from) return p;
    seen.add(p.id);
    const oldHandles = Array.from(new Set([...(p.oldHandles || []), c.from]));
    return { ...p, handle: c.to, oldHandles, updatedAt: now };
  });

  await kv.set(CATALOG_KEY, next);
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, changed: seen.size, backupKey, changes });
}
