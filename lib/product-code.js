// Short, human-friendly product codes: RD-0001, RD-0002, …
//
// Every product gets one the moment it's created (see upsertProduct in
// lib/catalog.js) and existing products are numbered once, oldest first
// (see ensureProductCodes). A code never changes and is never reused, even
// if a product is later deleted — so a code a customer quoted last month
// still means the same piece (or nothing), never a different one.
//
// Customers can use it three ways: type it into a WhatsApp/Instagram
// message, type royaledesigns.com.au/p/RD-0123 into a browser, or scan the
// QR code printed from the admin page (which opens that same short link).
export const CODE_PREFIX = 'RD-';
const PAD = 4;

export function formatCode(n) {
  return `${CODE_PREFIX}${String(n).padStart(PAD, '0')}`;
}

// "RD-0123" -> 123 (null for anything else).
export function codeNumber(code) {
  const m = /^RD-(\d+)$/.exec(typeof code === 'string' ? code : '');
  return m ? Number(m[1]) : null;
}

// Forgiving lookup input: "rd-123", "RD0123", " 123 " all become "RD-0123".
// Returns null when it isn't recognisably a code.
export function normalizeCode(input) {
  const m = /^\s*(?:rd)?[\s-]*(\d{1,6})\s*$/i.exec(typeof input === 'string' ? input : '');
  return m ? formatCode(Number(m[1])) : null;
}

// The next unused number across a list of products.
export function nextCodeNumber(products) {
  let max = 0;
  for (const p of products) {
    const n = codeNumber(p.code);
    if (n && n > max) max = n;
  }
  return max + 1;
}
