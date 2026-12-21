// Thin wrapper around a Redis-compatible KV store (Upstash Redis).
//
// Setup: in your Vercel project, go to Storage → Marketplace Database →
// search "Redis" → install the Upstash integration → connect it to this
// project. That automatically adds the right environment variables — no
// extra config needed here. (Older projects may instead see
// KV_REST_API_URL / KV_REST_API_TOKEN from the now-deprecated "Vercel KV"
// product — both naming schemes are supported below.)
//
// Everything in this file is safe to import even before it's connected:
// isKvConfigured() lets the rest of the app fall back to the static
// product catalog until you've set it up.

import { Redis } from '@upstash/redis';

function getCredentials() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return { url, token };
}

export function isKvConfigured() {
  const { url, token } = getCredentials();
  return Boolean(url && token);
}

let client = null;
function getClient() {
  if (client) return client;
  const { url, token } = getCredentials();
  if (!url || !token) {
    throw new Error(
      'Redis is not connected yet — in Vercel, go to Storage → Marketplace Database → Redis, then connect it to this project.'
    );
  }
  // cache: 'default' (not the library's own default of 'no-store') — a
  // 'no-store' fetch tells Next.js the page is dynamic, which switches off
  // the page cache entirely: every visit and every Googlebot crawl then ran
  // the server and re-read the whole catalog, which is what pushed Vercel's
  // free "Active CPU" allowance to 75% in Dec 2026. 'default' lets pages
  // like /shop and /product/[handle] be cached (see their `revalidate`).
  // Admin screens and writes are unaffected: Next.js doesn't cache these
  // authenticated POST requests, and admin edits call revalidatePath().
  client = new Redis({ url, token, cache: 'default' });
  return client;
}

// Minimal subset of the Redis API used elsewhere in this app, proxied
// lazily so importing this file never throws before it's configured.
export const kv = {
  get: (key) => getClient().get(key),
  set: (key, value, opts) => getClient().set(key, value, opts),
  del: (key) => getClient().del(key),
  sadd: (key, member) => getClient().sadd(key, member),
  srem: (key, member) => getClient().srem(key, member),
  smembers: (key) => getClient().smembers(key),
  // Used by the chat assistant's rate limit (app/api/chat/route.js).
  incr: (key) => getClient().incr(key),
  expire: (key, seconds) => getClient().expire(key, seconds),
};
