'use client';

import { useEffect, useState } from 'react';
import { useCurrency } from '@/lib/currency-context';
import { SYMBOL_LABELS } from '@/lib/currency-shared';

// Guesses the visitor's home currency from the time zone their device is set
// to (falling back to the browser language region). Only ever used to OFFER
// a switch — it never changes a price on its own.
//
// Why an offer and not an automatic switch: search engines render pages with
// their own time zone and language (usually US), so silently converting the
// prices would show them US$ amounts that don't match the A$ prices in the
// product feed and structured data — the kind of price mismatch Merchant
// Center disapproves for. A prompt leaves every price on the page in A$
// until a person taps it.
const CAD_ZONES = /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Whitehorse|Iqaluit|Yellowknife|Glace_Bay|Goose_Bay|Cambridge_Bay|Dawson|Dawson_Creek|Fort_Nelson|Inuvik|Rankin_Inlet|Resolute|Swift_Current|Thunder_Bay|Nipigon|Rainy_River|Atikokan|Creston|Blanc-Sablon|Pangnirtung|Montreal)$/;
const USD_ZONES = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Yakutat|Menominee|Metlakatla|Adak|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/Honolulu)$/;
const GBP_ZONES = /^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/;
const NZD_ZONES = /^Pacific\/(Auckland|Chatham)$/;
const EUR_ZONES = /^Europe\/(Berlin|Paris|Rome|Madrid|Amsterdam|Brussels|Dublin|Lisbon|Vienna|Stockholm|Copenhagen|Helsinki)$/;

function guessCurrency() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (GBP_ZONES.test(zone)) return 'GBP';
    if (CAD_ZONES.test(zone)) return 'CAD';
    if (USD_ZONES.test(zone)) return 'USD';
    if (NZD_ZONES.test(zone)) return 'NZD';
    if (EUR_ZONES.test(zone)) return 'EUR';
    if (/^Australia\//.test(zone)) return 'AUD';
    const lang = (navigator.language || '').toUpperCase();
    if (lang.endsWith('-GB')) return 'GBP';
    if (lang.endsWith('-CA')) return 'CAD';
    if (lang.endsWith('-NZ')) return 'NZD';
  } catch (e) {
    // no guess — stay on AUD
  }
  return null;
}

export default function CurrencyPrompt() {
  const { currency, setCurrency } = useCurrency();
  const [suggested, setSuggested] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const guess = guessCurrency();
    if (guess && guess !== 'AUD') setSuggested(guess);
  }, []);

  if (!suggested || dismissed || currency !== 'AUD') return null;

  return (
    <div className="bg-cream-dark border-b border-forest/10 text-forest-dark text-xs sm:text-sm px-4 py-2 flex items-center justify-center gap-3 flex-wrap">
      <span>Prices are shown in Australian dollars (A$).</span>
      <button
        type="button"
        onClick={() => setCurrency(suggested)}
        className="underline underline-offset-2 font-medium hover:text-gold-dark"
      >
        Show prices in {SYMBOL_LABELS[suggested] || suggested} ({suggested})
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss"
        className="text-forest/70 hover:text-forest-dark px-1"
      >
        ✕
      </button>
    </div>
  );
}
