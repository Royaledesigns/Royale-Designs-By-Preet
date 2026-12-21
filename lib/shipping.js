// Single source of truth for where this store actually ships and what it
// costs. Used by the checkout flow (Stripe's allowed countries + rate) AND
// by the Product structured data on each product page — pulling both from
// the same place means the "ships to / costs this much" info Google sees
// in search results can never drift out of sync with what a customer is
// actually charged at checkout.

// The EU countries we've actually configured a shipping rate for, not
// every EU member state.
export const EU_COUNTRIES = ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'IE', 'PT', 'AT', 'SE', 'DK', 'FI'];

export const SHIPPING_REGIONS = {
  AU: {
    countries: ['AU'],
    amount: 2000,
    display_name: 'Standard Shipping — Australia',
    delivery: { min: 5, max: 7 },
  },
  NZ: {
    countries: ['NZ'],
    amount: 3000,
    display_name: 'Standard Shipping — New Zealand',
    delivery: { min: 5, max: 8 },
  },
  INTL: {
    countries: ['US', 'CA', 'GB', ...EU_COUNTRIES],
    amount: 6000,
    display_name: 'International Shipping',
    delivery: { min: 6, max: 9 },
  },
  // Free, no shipping address collected at all — for a local customer
  // paying online and collecting the order in person. Excluded from the
  // Product structured data below (see buildShippingDetails) since it
  // isn't a real shipping option Google should advertise.
  PICKUP: {
    pickup: true,
    amount: 0,
    display_name: 'Local Pickup — Tarneit, VIC',
  },
};

// The countries covered by a real (non-pickup) shipping rate — used both
// for the shippingDetails above and for the Product structured data's
// hasMerchantReturnPolicy.applicableCountry (see app/product/[handle]/page.js),
// so the "we ship here" and "our return policy covers here" lists can never
// drift apart.
export function shippingCountries() {
  return Object.values(SHIPPING_REGIONS)
    .filter((region) => !region.pickup)
    .flatMap((region) => region.countries);
}

// Every piece is made to order — 1-3 weeks to make, before it even ships
// (set by the business owner on 30 Nov 2026; was 2-4 weeks). Shared by every
// region below since it's the same regardless of destination. Keep in step
// with the handling time in Google Merchant Center -> Delivery and returns.
export const HANDLING_TIME_DAYS = { min: 7, max: 21 };

// Builds the `shippingDetails` array for a Product's JSON-LD (see
// app/product/[handle]/page.js) — lets Google show real delivery cost and
// time directly in search results instead of nothing.
export function buildShippingDetails(currency = 'AUD') {
  return Object.values(SHIPPING_REGIONS)
    .filter((region) => !region.pickup)
    .map((region) => ({
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: (region.amount / 100).toFixed(2),
        currency,
      },
      shippingDestination: {
        '@type': 'DefinedRegion',
        addressCountry: region.countries,
      },
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: {
          '@type': 'QuantitativeValue',
          minValue: HANDLING_TIME_DAYS.min,
          maxValue: HANDLING_TIME_DAYS.max,
          // Google requires a unit on every QuantitativeValue — all of these
          // are business days. ("DAY" is the UN/CEFACT code Google accepts.)
          unitCode: 'DAY',
        },
        transitTime: {
          '@type': 'QuantitativeValue',
          minValue: region.delivery.min,
          maxValue: region.delivery.max,
          unitCode: 'DAY',
        },
      },
    }));
}
