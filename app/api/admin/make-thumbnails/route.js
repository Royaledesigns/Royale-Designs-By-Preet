import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAllProductsAdmin } from '@/lib/catalog';
import { isBlobConfigured, createThumbnailFor } from '@/lib/blob';
import { kv, isKvConfigured } from '@/lib/kv';
import { thumbUrlFor, THUMBS_READY_KEY } from '@/lib/thumbs';

// One-time (safely re-runnable) backfill that creates the small grid
// thumbnail for every photo uploaded before thumbnails existed — see
// lib/thumbs.js for what they are and why. Works through a bounded batch
// per call (so it fits inside the function time limit); the admin page's
// "Make shop photos lighter" button simply calls this again until
// `remaining` is 0. When nothing is left to do it flips the "thumbs-ready"
// flag, and only from that point do the shop grids start using thumbnails.
//
// Never touches the original photos, product records, URLs, structured data
// or sitemap — it only ADDS files under thumbs/ in storage.
//
// Protected by proxy.js's /api/admin/:path* matcher like every admin route.
export const runtime = 'nodejs';
export const maxDuration = 60;

const DEFAULT_BATCH_SIZE = 12;
const MAX_BATCH_SIZE = 25;

async function thumbExists(url) {
  try {
    const res = await fetch(thumbUrlFor(url), { method: 'HEAD', cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(request) {
  if (!isBlobConfigured() || !isKvConfigured()) {
    return NextResponse.json(
      { error: 'Photo storage or the database isn’t connected, so thumbnails can’t be made.' },
      { status: 400 }
    );
  }

  const { searchParams } = new URL(request.url);
  const requested = Number(searchParams.get('limit'));
  const limit = Math.min(requested > 0 ? requested : DEFAULT_BATCH_SIZE, MAX_BATCH_SIZE);

  try {
    const all = await getAllProductsAdmin();
    // Only photos we store ourselves (thumbUrlFor is null for anything else,
    // e.g. an un-rehosted Instagram URL — those simply keep the original).
    const candidates = all.map((p) => p.image).filter((url) => thumbUrlFor(url));

    const missing = [];
    // Checked a few at a time so the HEAD requests don't all fire at once.
    for (let i = 0; i < candidates.length; i += 10) {
      const chunk = candidates.slice(i, i + 10);
      const exists = await Promise.all(chunk.map(thumbExists));
      chunk.forEach((url, j) => {
        if (!exists[j]) missing.push(url);
      });
    }

    const batch = missing.slice(0, limit);
    let created = 0;
    let failed = 0;
    for (const url of batch) {
      if (await createThumbnailFor(url)) created += 1;
      else failed += 1;
    }

    const remaining = Math.max(missing.length - created, 0);
    let ready = false;
    if (remaining === 0) {
      await kv.set(THUMBS_READY_KEY, Date.now());
      ready = true;
      // Show the lighter grids right away instead of waiting out the 5-minute page cache.
      revalidatePath('/', 'layout');
    }

    return NextResponse.json({
      total: candidates.length,
      created,
      failed,
      remaining,
      ready,
    });
  } catch (err) {
    console.error('make-thumbnails failed:', err);
    return NextResponse.json({ error: err.message || 'Could not make thumbnails.' }, { status: 500 });
  }
}
