import Script from 'next/script';

// Google tag (gtag.js) — lets Google Analytics 4 and Google Ads see which
// ads/searches lead to someone tapping a WhatsApp button, so ad spend can be
// judged by real enquiries. Completely inactive until one of these is set in
// Vercel (Settings -> Environment Variables) and the site is redeployed:
//   NEXT_PUBLIC_GA_MEASUREMENT_ID   e.g. G-XXXXXXXXXX  (Google Analytics 4)
//   NEXT_PUBLIC_GOOGLE_ADS_ID       e.g. AW-1234567890 (Google Ads)
// The events themselves are sent from lib/track-event.js.
//
// Privacy: for visitors in the UK and Europe the tag starts with every
// storage permission denied (Google Consent Mode v2), so no advertising or
// analytics cookies are set for them and Google only receives anonymous,
// cookie-less pings. Everyone else is tracked normally. If a cookie banner is
// added later, it can call gtag('consent', 'update', {...}) to grant these.

const SAFE_ID = /^[A-Za-z0-9-]{4,40}$/;
const GA_ID = SAFE_ID.test(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '')
  ? process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
  : null;
const ADS_ID = SAFE_ID.test(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || '')
  ? process.env.NEXT_PUBLIC_GOOGLE_ADS_ID
  : null;

// EEA + UK + Switzerland.
const CONSENT_REGIONS = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU',
  'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES',
  'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
];

export default function GoogleTag() {
  const primary = GA_ID || ADS_ID;
  if (!primary) return null;

  const configs = [GA_ID, ADS_ID]
    .filter(Boolean)
    .map((id) => `gtag('config', '${id}');`)
    .join('\n');

  const init = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
  region: ${JSON.stringify(CONSENT_REGIONS)}
});
gtag('js', new Date());
${configs}
`;

  return (
    <>
      <Script id="google-tag-init" strategy="afterInteractive">
        {init}
      </Script>
      <Script
        id="google-tag-lib"
        src={`https://www.googletagmanager.com/gtag/js?id=${primary}`}
        strategy="afterInteractive"
      />
    </>
  );
}
