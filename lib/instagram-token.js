// Keeps the Instagram access token alive automatically.
//
// Instagram's long-lived tokens expire 60 days after they're issued, but they
// can be swapped for a fresh 60-day token at any point after they're 24 hours
// old. A small daily job (app/api/cron/refresh-instagram-token, scheduled in
// vercel.json) does that swap about every 20 days and keeps the newest token
// in the database. Everything that talks to Instagram calls
// getInstagramToken() instead of reading INSTAGRAM_ACCESS_TOKEN directly.
//
// INSTAGRAM_ACCESS_TOKEN in Vercel is only the starting point: if you ever
// paste in a brand-new token there (for example after generating one in the
// Meta dashboard because the old one fully expired), the saved copy is
// ignored automatically and the new one is used and refreshed from then on.

import { createHash } from 'crypto';
import { kv, isKvConfigured } from './kv';

const KEY = 'instagram:token';
const REFRESH_AFTER_MS = 20 * 24 * 60 * 60 * 1000;

function fingerprint(token) {
  return createHash('sha256').update(token).digest('hex').slice(0, 12);
}

async function readStored(envToken) {
  if (!isKvConfigured()) return null;
  try {
    const record = await kv.get(KEY);
    if (record && record.token && record.envFingerprint === fingerprint(envToken)) {
      return record;
    }
  } catch (err) {
    console.error('Instagram token lookup failed, using the Vercel one:', err.message);
  }
  return null;
}

// The token every Instagram call should use (or null if none is set up).
export async function getInstagramToken() {
  const envToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!envToken) return null;
  const record = await readStored(envToken);
  return record ? record.token : envToken;
}

// Swaps the current token for a fresh 60-day one when it's due. Safe to call
// as often as you like — it does nothing until the saved token is ~20 days
// old. Never returns or logs the token itself.
export async function refreshInstagramTokenIfNeeded({ force = false } = {}) {
  const envToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!envToken) return { status: 'skipped', reason: 'INSTAGRAM_ACCESS_TOKEN is not set' };
  if (!isKvConfigured()) return { status: 'skipped', reason: 'database not connected' };

  const record = await readStored(envToken);
  const now = Date.now();
  if (!force && record && now - record.refreshedAt < REFRESH_AFTER_MS) {
    return {
      status: 'skipped',
      reason: 'saved token is still fresh',
      daysSinceRefresh: Math.floor((now - record.refreshedAt) / 86400000),
    };
  }

  const current = record ? record.token : envToken;
  const res = await fetch(
    `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(current)}`,
    { cache: 'no-store' }
  );
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    const message = body?.error?.message || `Instagram answered ${res.status}`;
    throw new Error(`Instagram token refresh failed: ${message}`);
  }

  const expiresInMs = (Number(body.expires_in) || 60 * 24 * 60 * 60) * 1000;
  await kv.set(KEY, {
    token: body.access_token,
    refreshedAt: now,
    expiresAt: now + expiresInMs,
    envFingerprint: fingerprint(envToken),
  });
  return { status: 'refreshed', expiresAt: new Date(now + expiresInMs).toISOString() };
}
