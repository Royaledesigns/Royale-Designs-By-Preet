import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { kv, isKvConfigured } from '@/lib/kv';
import { getAllProductsAdmin } from '@/lib/catalog';

// Bulk title/description update for many products at once (used for the
// Dec 2026 rewrite of every listing). Only `title` and `description` are
// touched — price, photos, sizes, status, Instagram link, code and web
// address (handle) all stay exactly as they are.
//
// Safety: before writing, the whole catalogue is copied to a backup key
// (products:catalog:backup:<timestamp>) kept for 90 days, so the change
// can be undone in one request:
//   POST { updates: [{ id, title, description }, ...] }  → applies, returns backupKey
//   POST { restoreFrom: "products:catalog:backup:..." }   → puts the backup back
//
// Protected by proxy.js (/api/admin/:path*).
export const runtime = 'nodejs';

const CATALOG_KEY = 'products:catalog';
const BACKUP_PREFIX = `${CATALOG_KEY}:backup:`;
const BACKUP_SECONDS = 90 * 24 * 60 * 60;

export async function POST(request) {
  if (!isKvConfigured()) {
    return NextResponse.json({ error: 'The product database is not connected.' }, { status: 500 });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  // Undo: restore a backup made by an earlier bulk update.
  if (body?.restoreFrom) {
    if (typeof body.restoreFrom !== 'string' || !body.restoreFrom.startsWith(BACKUP_PREFIX)) {
      return NextResponse.json({ error: 'Not a backup key.' }, { status: 400 });
    }
    const backup = await kv.get(body.restoreFrom);
    if (!Array.isArray(backup) || backup.length === 0) {
      return NextResponse.json({ error: 'Backup not found or empty.' }, { status: 404 });
    }
    await kv.set(CATALOG_KEY, backup);
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, restored: backup.length });
  }

  const updates = Array.isArray(body?.updates) ? body.updates : [];
  if (updates.length === 0) {
    return NextResponse.json({ error: 'No updates given.' }, { status: 400 });
  }

  // Read the catalogue the same way the rest of the site does (this also
  // runs the one-off legacy migration if it were ever needed).
  await getAllProductsAdmin();
  const all = await kv.get(CATALOG_KEY);
  if (!Array.isArray(all) || all.length === 0) {
    return NextResponse.json({ error: 'Could not read the catalogue.' }, { status: 500 });
  }

  const backupKey = `${BACKUP_PREFIX}${Date.now()}`;
  await kv.set(backupKey, all, { ex: BACKUP_SECONDS });

  const byId = new Map();
  for (const u of updates) {
    const id = typeof u?.id === 'string' ? u.id : null;
    const title = typeof u?.title === 'string' ? u.title.trim().slice(0, 120) : '';
    const description = typeof u?.description === 'string' ? u.description.trim().slice(0, 1000) : '';
    if (id && title && description) byId.set(id, { title, description });
  }

  const now = Date.now();
  let changed = 0;
  // Patched by position so products that (from older bugs) share an id are
  // never merged — only the first record with each id is updated.
  const seen = new Set();
  const next = all.map((p) => {
    const u = byId.get(p.id);
    if (!u || seen.has(p.id)) return p;
    seen.add(p.id);
    changed += 1;
    return { ...p, title: u.title, description: u.description, updatedAt: now };
  });

  await kv.set(CATALOG_KEY, next);
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, changed, notFound: byId.size - changed, backupKey });
}
