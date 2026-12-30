// Reads an outfit's colour from its title ("Hot Pink and Teal Contrast
// Sharara Set" -> "Hot Pink/Teal") for Google Merchant Center's `color`
// attribute and the product page's structured data. Titles follow the house
// style of colour first, then the fabric/work, then the garment, so the colour
// words are the ones at the start. Returns '' when no colour is named
// (e.g. "Bridal Kundan Jewellery Set", "Suit in Your Choice of Colour").
// A product can override this with its own `color` field.

const COLOURS = new Set(
  (
    'red maroon wine burgundy rust orange peach coral pink blush magenta fuchsia rani rose onion ' +
    'purple plum lavender lilac mauve violet blue navy teal turquoise aqua green mint sage emerald ' +
    'olive lime bottle mehndi yellow mustard lemon gold golden beige cream ivory white black grey ' +
    'gray silver brown coffee chocolate tan nude champagne copper bronze multicolour multicolor ' +
    'rainbow ruby caramel pistachio'
  ).split(' ')
);

// Words that only describe a colour ("Hot" Pink, "Powder" Blue).
const SHADES = new Set(
  (
    'hot pastel powder baby dusty light dark deep royal sea kerosene pinkish greyish bluish brick ' +
    'dull bright soft pale neon steel sky ice parrot antique metallic burnt silvery'
  ).split(' ')
);

// Two of these side by side are two colours ("Red White" -> "Red/White"),
// unlike blends such as "Navy Blue" or "Golden Beige".
const PRIMARY = new Set(['red', 'white', 'black', 'blue', 'green', 'yellow', 'pink', 'orange', 'purple']);

const norm = (w) => w.toLowerCase().replace(/[^a-z]/g, '');
const isColourWord = (w) => COLOURS.has(norm(w)) || SHADES.has(norm(w));

export function colourFromTitle(title) {
  const words = String(title || '').split(/\s+/).filter(Boolean);
  let i = 0;
  // Allow a few leading descriptive words ("Signature Royale Red …").
  for (let skipped = 0; i < words.length && skipped < 3 && !isColourWord(words[i]); i++, skipped++) {
    if (['with', 'in', 'for'].includes(norm(words[i]))) return '';
  }
  const groups = [];
  let current = [];
  for (; i < words.length; i++) {
    const w = words[i];
    if (isColourWord(w)) {
      const prev = current[current.length - 1];
      if (current.length === 1 && PRIMARY.has(norm(prev)) && PRIMARY.has(norm(w))) {
        groups.push(current);
        current = [];
      }
      current.push(w);
    } else if ((norm(w) === 'and' || w === '&') && current.length) {
      groups.push(current);
      current = [];
    } else {
      break;
    }
  }
  if (current.length) groups.push(current);
  return groups
    .filter((g) => g.some((w) => COLOURS.has(norm(w))))
    .map((g) => g.join(' '))
    .slice(0, 3) // Google allows up to 3 colours, separated by "/".
    .join('/');
}

export function productColour(product) {
  const own = typeof product?.color === 'string' ? product.color.trim() : '';
  return own || colourFromTitle(product?.title);
}
