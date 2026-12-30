'use client';

import { useEffect, useRef, useState } from 'react';
import siteConfig from '@/components/SiteConfig';
import { SHIPPING_REGIONS, HANDLING_TIME_DAYS, FAST_TOTAL_DAYS } from '@/lib/shipping';

// Floating "chat with us" widget shown on every page (mounted once in
// app/layout.js). Answers common questions (shipping, sizing, returns,
// custom stitching, etc.) using the AI assistant at /api/chat, which is
// grounded in real facts about the business so it doesn't make things up.
const GREETING = `Hi! I can help you find an outfit for your occasion, or answer questions about shipping, custom made pieces and ordering. What are you looking for?`;

// Shipping questions are BY FAR the most common thing customers ask, and
// the answer is always one of a handful of fixed facts — so instead of
// waiting on the AI for these, we answer instantly with zero network
// round-trip. Prices and times come from lib/shipping.js, the same source
// as the product pages and Google's shipping info, so they can't drift.
// Anything else goes to the AI assistant.
// INTL here only answers for Europe — USA, Canada and UK get their own
// faster reply above (FAST_TOTAL_DAYS).
const REGION_LABELS = { AU: 'Australia', NZ: 'New Zealand', INTL: 'Europe' };
const MAKING_TIME = `${Math.round(HANDLING_TIME_DAYS.min / 7)}–${Math.round(HANDLING_TIME_DAYS.max / 7)} weeks`;
const SUPPORTED_COUNTRY_ALIASES = [
  { region: 'AU', names: ['australia', 'aus'] },
  { region: 'NZ', names: ['new zealand', 'nz'] },
  { region: 'INTL', fast: 'the USA', names: ['usa', 'us', 'united states', 'america'] },
  { region: 'INTL', fast: 'Canada', names: ['canada'] },
  { region: 'INTL', fast: 'the UK', names: ['uk', 'united kingdom', 'britain', 'england', 'scotland', 'wales'] },
  {
    region: 'INTL',
    names: [
      'europe', 'germany', 'france', 'italy', 'spain', 'netherlands', 'ireland',
      'portugal', 'austria', 'sweden', 'denmark', 'finland', 'belgium',
    ],
  },
];
// Countries customers of a South Asian bridal brand commonly ask about
// that we don't currently deliver to — flagged so the fallback is a
// specific, honest "not yet, but message us" instead of a vague one.
const KNOWN_UNSUPPORTED_COUNTRIES = [
  'india', 'pakistan', 'bangladesh', 'sri lanka', 'nepal', 'singapore',
  'malaysia', 'uae', 'united arab emirates', 'dubai', 'fiji', 'south africa',
  'japan', 'china', 'philippines', 'indonesia', 'kenya', 'qatar', 'saudi arabia',
];

function findShippingRegion(lowerText) {
  for (const entry of SUPPORTED_COUNTRY_ALIASES) {
    if (entry.names.some((n) => lowerText.includes(n))) return entry;
  }
  return null;
}

// Returns an instant reply string for shipping/country questions, or null
// if this isn't one (so the caller falls back to the AI).
function getInstantShippingReply(text) {
  const lower = text.toLowerCase();
  if (!/\b(ship|shipping|deliver|delivery|send)\b/i.test(lower)) return null;

  const match = findShippingRegion(lower);
  if (match?.fast) {
    const info = SHIPPING_REGIONS[match.region];
    return `Yes, we ship to ${match.fast}: $${info.amount / 100} AUD standard shipping, and your outfit arrives in about ${FAST_TOTAL_DAYS.min}–${FAST_TOTAL_DAYS.max} business days from ordering, making time included. Express is available on request, just ask on WhatsApp.`;
  }
  if (match) {
    const region = match.region;
    const info = SHIPPING_REGIONS[region];
    return `Yes, we ship to ${REGION_LABELS[region]}: $${info.amount / 100} AUD standard shipping, about ${info.delivery.min}–${info.delivery.max} business days after dispatch. Every piece is made to order, so allow about ${MAKING_TIME} for making first. Express is available on request, just ask on WhatsApp.`;
  }

  const unsupported = KNOWN_UNSUPPORTED_COUNTRIES.find((c) => lower.includes(c));
  if (unsupported) {
    return `We don't currently ship there directly — but message us on WhatsApp and we'll see what we can do.`;
  }

  return `We currently deliver to ${siteConfig.shipsTo.join(', ')}. Where are you hoping to ship to?`;
}

// Turns "WhatsApp" mentions and links to this website in a reply into real
// clickable links (product suggestions arrive as full royaledesigns.com.au
// URLs). Only links to this site are made clickable — anything else stays
// plain text.
const SITE_LINK = /(https?:\/\/(?:www\.)?royaledesigns\.com\.au\/[^\s)]*[^\s).,!?])/gi;

function renderWithLinks(text) {
  return text.split(SITE_LINK).flatMap((chunk, i) => {
    if (i % 2 === 1) {
      const path = chunk.replace(/^https?:\/\/(?:www\.)?royaledesigns\.com\.au/i, '') || '/';
      return [
        <a key={`l${i}`} href={path} className="underline font-medium hover:text-gold break-words">
          {path.startsWith('/product/') ? 'View piece' : chunk}
        </a>,
      ];
    }
    return chunk.split(/(WhatsApp)/gi).map((part, j) =>
      /^whatsapp$/i.test(part) ? (
        <a
          key={`w${i}-${j}`}
          href={siteConfig.social.whatsapp}
          target="_blank"
          rel="noreferrer"
          className="underline font-medium hover:text-gold"
        >
          {part}
        </a>
      ) : (
        part
      )
    );
  });
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: 'assistant', text: GREETING }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: 'user', text }];
    setMessages(nextMessages);
    setInput('');

    // Shipping questions are answered instantly, with no API call at all.
    const instantReply = getInstantShippingReply(text);
    if (instantReply) {
      setMessages((prev) => [...prev, { role: 'assistant', text: instantReply }]);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: nextMessages.slice(0, -1) }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not get a reply right now.');
      }

      // The reply streams in as plain text chunks — append each one to a
      // live assistant bubble so it visibly types itself out instead of
      // the shopper waiting on "Typing…" for the whole answer at once.
      let streamed = '';
      let started = false;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        streamed += chunk;
        if (!started) {
          started = true;
          setLoading(false);
          setMessages((prev) => [...prev, { role: 'assistant', text: streamed }]);
        } else {
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = { ...next[next.length - 1], text: streamed };
            return next;
          });
        }
      }
      if (!started) {
        throw new Error('Could not get a reply right now.');
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err.message || 'Something went wrong — please try again.', isError: true },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[92vw] max-w-[360px] h-[70vh] max-h-[520px] bg-cream border border-forest/15 rounded-sm shadow-xl flex flex-col overflow-hidden">
          <div className="bg-forest text-cream px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div>
              <p className="font-serif text-lg leading-tight">{siteConfig.shortName}</p>
              <p className="text-[11px] uppercase tracking-widest text-cream/70">Chat with us</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-cream/10 transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] text-sm leading-relaxed px-3.5 py-2.5 rounded-sm ${
                    m.role === 'user'
                      ? 'bg-forest text-cream'
                      : m.isError
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-white text-forest-dark border border-forest/10'
                  }`}
                >
                  {renderWithLinks(m.text)}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white text-forest/60 border border-forest/10 text-sm px-3.5 py-2.5 rounded-sm">
                  Typing…
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-forest/10 p-3 flex-shrink-0 bg-cream">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question…"
              className="flex-1 border border-forest/20 rounded-sm px-3 py-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-gold"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-full bg-gold text-forest-dark hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 12h16M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close chat' : 'Chat with us'}
        className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-forest text-cream shadow-lg flex items-center justify-center hover:bg-forest-dark transition-colors"
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path
              d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>
    </div>
  );
}
