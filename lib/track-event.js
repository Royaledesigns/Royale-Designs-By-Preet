'use client';

import { track } from '@vercel/analytics';

// Also tells Google Analytics / Google Ads (only if the Google tag is set up —
// see components/GoogleTag.js; otherwise window.gtag doesn't exist and this
// does nothing). Taps on an order / size-question / measurements / order
// confirmation WhatsApp button count as a "lead" (generate_lead) — that's the
// event to mark as a key event in Analytics or import into Google Ads as the
// conversion to optimise for. General WhatsApp taps (e.g. the header button)
// are still recorded as whatsapp_click, just not as leads.
const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
const ADS_LEAD_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL;
const LEAD_CONTEXTS = new Set(['order', 'size_request', 'measurements', 'order_confirmation']);

function sendToGoogle(event, details) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  try {
    const params = {};
    if (details.location) params.location = details.location;
    if (details.context) params.context = details.context;
    if (details.product) params.item_name = details.product;

    if (event === 'WhatsApp Channel Click') {
      window.gtag('event', 'whatsapp_channel_click', params);
      return;
    }
    window.gtag('event', 'whatsapp_click', params);
    if (LEAD_CONTEXTS.has(details.context)) {
      window.gtag('event', 'generate_lead', { ...params, currency: 'AUD' });
      if (ADS_ID && ADS_LEAD_LABEL) {
        window.gtag('event', 'conversion', { send_to: `${ADS_ID}/${ADS_LEAD_LABEL}` });
      }
    }
  } catch {
    // Never let analytics break the actual click.
  }
}

// Logs a "someone tried to contact me" moment in two places at once:
//
// 1. Vercel Analytics' custom events (track()) — sent either way, so if
//    you ever upgrade to a Vercel Pro team, this starts showing up there
//    too with no code change needed. On the free Hobby plan these are
//    silently discarded by Vercel rather than shown anywhere, which is
//    exactly why #2 exists.
// 2. Your Google Sheet (via /api/track-event — see that route for why),
//    which is what actually lets you see these counts today for free,
//    right alongside your Contact Form / Newsletter Signup rows.
//
// Fire-and-forget on purpose: this is called from onClick handlers on
// links that are about to open WhatsApp in a new tab, so nothing here
// should ever delay or block that from happening.
export function logContactEvent(event, details = {}) {
  track(event, details);
  sendToGoogle(event, details);

  try {
    fetch('/api/track-event', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ event, ...details }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never let analytics logging break the actual click.
  }
}
