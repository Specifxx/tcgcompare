// SHIPPING ON THE PRICE ROWS (Reddit feedback, 2026-12-21: "show item price, shipping, total before tax and destination; let
// shoppers sort by known delivered cost"). A buyer found US$20 postage on boxes we had listed at item price, enough to change which
// deal wins. Best Basket already used the sister sites' measured shipping (lib/borrowed-shipping.ts, data/shipping/borrowed.json,
// refreshed daily from DexCompare's and MTG Compare's weekly checkout probes); this puts the same figures on the product page's
// store rows.
//
// Rules (tests/store-shipping.test.ts):
//   • only a store the sisters MEASURED at its own checkout, matched by host AND market, in the market's own currency, measured in
//     the last MAX_AGE_DAYS: never a guessed or typed rate;
//   • one item at THIS row's price (lib/shipping-quote.ts quoteAt): a free-over-$X threshold counts only when the measured item at
//     or under this price was quoted free; under the store's cheapest measured item there is no figure (a free quote there could be
//     a threshold the one box does not reach);
//   • `shippingCents` is the cheapest measured address (what "Price + shipping" adds), `shippingMaxCents` the dearest: a range is
//     shown as a range ("from $X total"), never one end as a fact;
//   • a row that already carries its own postage (an eBay listing's stated postage) is never touched, so nothing is counted twice;
//     eBay, TCGplayer and Amazon rows get nothing here (their shipping is the marketplace's own, per seller);
//   • nothing is stored: the figures are added when the page renders, from the bundled snapshot (no request-time fetch).
import fs from "node:fs";
import path from "node:path";
import { EMPTY_BORROWED, validBorrowed, type BorrowedShipping } from "./borrowed-shipping";
import { quoteAt } from "./shipping-quote";
import { CURRENCY, type Market, type Offer } from "./site-types";

/** A measurement older than this is not shown (the probe runs weekly; a few missed runs are tolerated, a stale rate is not). */
export const MAX_AGE_DAYS = 30;

const MARKETPLACE = /^(ebay|tcgplayer|amazon)/;

/** The offers with each store row's measured shipping for one item at its price, where the sisters measured that store. Pure. */
export function withMeasuredShipping(offers: readonly Offer[], snap: BorrowedShipping, now = Date.now()): Offer[] {
  return offers.map((o) => {
    if (o.shippingCents != null || MARKETPLACE.test(o.source) || !(o.cents > 0)) return o;
    const s = snap.stores[o.source];
    if (!s || s.market !== o.market || s.currency !== o.currency || s.currency !== CURRENCY[o.market]) return o;
    const at = Date.parse(s.measuredAt);
    if (!Number.isFinite(at) || now - at > MAX_AGE_DAYS * 86_400_000) return o;
    const listed = (snap.addresses[o.market] ?? []).map((a) => a.id);
    const ids = listed.length ? listed : [...new Set(s.points.flatMap((p) => Object.keys(p.rates)))];
    const q = quoteAt(s, ids, o.cents);
    if (!q) return o;
    return {
      ...o,
      shippingCents: q.minCents,
      shippingMaxCents: q.maxCents,
      ...(q.freeAtCents != null ? { shippingFreeAtCents: q.freeAtCents } : {}),
      shippingMeasuredAt: s.measuredAt.slice(0, 10),
    };
  });
}

/** The cities each market's stores were quoted to ("New York, San Francisco, Dallas and Chicago"), for "shipping to …". Pure. */
export function shipDestinations(snap: BorrowedShipping): Partial<Record<Market, string[]>> {
  const out: Partial<Record<Market, string[]>> = {};
  for (const [m, list] of Object.entries(snap.addresses)) if (list?.length) out[m as Market] = list.map((a) => a.label);
  return out;
}

let cached: BorrowedShipping | null = null;
/** The bundled snapshot, read once per server instance. */
export function borrowedShipping(): BorrowedShipping {
  if (cached) return cached;
  try {
    cached = validBorrowed(JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/shipping/borrowed.json"), "utf8")));
  } catch {
    cached = EMPTY_BORROWED;
  }
  return cached;
}

/** The page's offers with measured shipping, and where it was measured to. */
export function shippedOffers(offers: readonly Offer[]): { offers: Offer[]; shipTo: Partial<Record<Market, string[]>> } {
  const snap = borrowedShipping();
  return { offers: withMeasuredShipping(offers, snap), shipTo: shipDestinations(snap) };
}
