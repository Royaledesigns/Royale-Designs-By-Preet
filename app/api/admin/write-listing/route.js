import { NextResponse } from 'next/server';
import { getCategories } from '@/lib/catalog';

// "✦ Write with AI" in the admin dashboard (app/admin/products/page.js).
// Looks at the product photo (plus the Instagram caption or any notes
// already in the description box) and writes a clean title and a short
// description in the house style. Nothing is saved here — the admin card
// fills its boxes, and Preet checks them and presses Save/Publish herself.
//
// The description doubles as the product's Google text: its first ~155
// characters become the search-result snippet (see buildSeoDescription in
// app/product/[handle]/page.js), so the prompt asks for the most useful
// words first.
//
// Protected by proxy.js (/api/admin/:path*). Uses the same free
// GEMINI_API_KEY as the chat; tries the stronger vision model first and a
// lighter one if Google is busy or the free daily quota is used up.
export const runtime = 'nodejs';
// Room for a slow AI answer plus a fallback, so the page gets a real
// message instead of Vercel's own timeout page.
export const maxDuration = 60;

// The fast Flash-Lite models go first: the stronger gemini-3.8-flash often
// took 80+ seconds on the free tier or was turned away as "high demand"
// (Dec 2026), and Flash-Lite answers in a few seconds. It stays last as a
// fallback.
const MODELS = (process.env.GEMINI_LISTING_MODELS || 'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
const apiUrl = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

// Real titles in the house style, so the model copies it.
const STYLE_EXAMPLES = [
  'Multi-Coloured Embellished Lehenga',
  'Purplish Pink Embellished Gharara',
  'Metallic Bronze Gharara',
  'Golden Beige Embellished Sharara',
  'Sea Green Anarkali',
  'Metallic Gold Silk Suit',
  'Dark Maroon Embellished Suit',
];

// Instagram captions start with the same ordering notice; it says nothing
// about the piece, so it's cut before the caption goes to the model.
function stripNotice(text) {
  const t = String(text || '');
  const cut = t.search(/dear\s+customers?\b/i);
  return (cut === -1 ? t : t.slice(0, cut)).trim().slice(0, 1500);
}

function buildPrompt({ category, title, notes, price, customStitch }) {
  const categoryLabel = getCategories().find((c) => c.slug === category)?.label;
  return `You write product listings for Royale Designs by Preet ("A Place Of True Elegance"), a premium South Asian bridal and ethnic wear boutique in Melbourne. Look at the photo and write a title and a description for this piece.

What we already know (may be empty):
- Category: ${categoryLabel || 'not set'}
- Current title: ${title || 'none'}
- Owner's notes or Instagram caption: ${notes || 'none'}
- Price: ${price ? `$${price} AUD` : 'not set'}

TITLE rules:
- House style: [Colour] [Standout detail: embroidery, mirror work, embellishment, fabric] [Garment type]. Real examples: ${STYLE_EXAMPLES.map((t) => `"${t}"`).join(', ')}.
- 3 to 7 words, Title Case, no quotation marks, no full stop, no emojis.
- Garment type must match what's in the photo and the category (Lehenga, Gharara, Sharara, Anarkali, Suit, Dupatta, Jutti, etc.).
- No filler words: never "stunning", "beautiful", "gorgeous", "presenting", "new design".

DESCRIPTION rules:
- 2 or 3 sentences, 160 to 320 characters in total, warm and elegant, written for a shopper.
- Put the most useful words first (colour, garment, standout detail), because the first sentence is shown in Google results.
- Only describe what you can see in the photo or what the owner's notes say. If the notes name a fabric or technique, use it; otherwise don't guess a fabric name.
- You may suggest suitable occasions (e.g. mehndi, sangeet, reception, Diwali, Eid, wedding guest) when the style clearly fits.
- Do not mention prices, discounts, sales, delivery times, India, or where it is made. No emojis, hashtags or exclamation marks.
${customStitch ? '- End with a short line saying it can be custom made to your measurements.' : '- Do not mention custom stitching or measurements.'}

Reply as JSON only: {"title": "...", "description": "..."}`;
}

function cleanTitle(t) {
  return String(t || '')
    .split('\n')[0]
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .replace(/\.$/, '')
    .trim()
    .slice(0, 90);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const { imageUrl, category, title, description, price, customStitch } = body || {};
  if (!imageUrl) {
    return NextResponse.json({ error: 'Add a photo first — the AI writes from the photo.' }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY is not set in Vercel.' }, { status: 500 });
  }

  // Gemini needs the image bytes, not a link, so fetch the photo first.
  let imageBase64;
  let mimeType;
  try {
    const imgRes = await fetch(imageUrl, { cache: 'no-store' });
    if (!imgRes.ok) throw new Error(`status ${imgRes.status}`);
    mimeType = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0];
    imageBase64 = Buffer.from(await imgRes.arrayBuffer()).toString('base64');
  } catch (err) {
    console.error('write-listing: could not load photo:', err);
    return NextResponse.json({ error: 'Could not load the product photo.' }, { status: 502 });
  }

  const prompt = buildPrompt({
    category,
    title,
    notes: stripNotice(description),
    price,
    customStitch: customStitch !== false,
  });
  let lastStatus = 0;

  for (const model of MODELS) {
    let res;
    try {
      res = await fetch(apiUrl(model), {
        // Give up on one model after 20 seconds and try the next.
        signal: AbortSignal.timeout(20000),
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }, { inlineData: { mimeType, data: imageBase64 } }],
            },
          ],
          // Room for the model's "thinking" as well as the reply — at 500 the
          // stronger model's answer was cut off mid-JSON (Dec 2026).
          generationConfig: { responseMimeType: 'application/json', temperature: 0.5, maxOutputTokens: 4096 },
        }),
        cache: 'no-store',
      });
    } catch (err) {
      console.error(`write-listing: could not reach ${model}:`, err);
      continue;
    }
    lastStatus = res.status;
    if (!res.ok) {
      console.error(`write-listing: ${model} failed ${res.status}:`, (await res.text().catch(() => '')).slice(0, 300));
      if ([429, 500, 503, 404].includes(res.status)) continue;
      break;
    }
    const data = await res.json().catch(() => null);
    const raw = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    let parsed = null;
    try {
      parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ''));
    } catch {
      console.error(`write-listing: ${model} returned non-JSON:`, raw.slice(0, 300));
      continue;
    }
    const outTitle = cleanTitle(parsed?.title);
    const outDescription = String(parsed?.description || '').trim().slice(0, 600);
    if (outTitle && outDescription) {
      return NextResponse.json({ title: outTitle, description: outDescription });
    }
  }

  const friendly =
    lastStatus === 429
      ? "Today's free AI allowance is used up — try again tomorrow, or write it yourself."
      : lastStatus === 401 || lastStatus === 403 || lastStatus === 400
        ? 'Google rejected the request — check GEMINI_API_KEY in Vercel.'
        : 'The AI is busy right now — try again in a minute.';
  return NextResponse.json({ error: friendly }, { status: 502 });
}
