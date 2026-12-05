// The estimate on the eBay search row (owner, 2026-12-05: "for ALL estimated eBay prices (when there is no eBay price) make it
// just a little less than the current lowest price"). This site has no eBay keyset and claims no eBay price
// (lib/no-ebay-prices.ts): the number is OUR estimate, 2.5% under the cheapest in-stock STORE price in the market's own currency
// (one price per store; never eBay, TCGplayer or Amazon, never pre-orders, never converted), rounded down to the cent so it is
// always below the lowest store price and never above it. No store in stock: no estimate. It is always labelled
// "Estimate · not eBay's price", never a sort, the best price, a deal, an alert, the feed or JSON-LD, and it is never written
// to data/. Never on an Amazon row: Amazon's Associates Program Policies (2(b), April 2026) allow a price on an Amazon product
// only from Amazon or its API.
import type { Offer } from "./site-types";

const NOT_STORES = new Set(["ebay", "tcgplayer", "amazon"]);
export const BELOW_LOWEST = 0.975;

export function estimateBelowLowest(offers: readonly Offer[], currency: string): { cents: number; n: number } | null {
  // one price per store (its cheapest), so two listings of one shop never count twice
  const byStore = new Map<string, number>();
  for (const o of offers) {
    if (!o.inStock || o.preorder || !(o.cents > 0) || o.currency !== currency || NOT_STORES.has(o.source) || o.source.startsWith("amazon")) continue;
    const prev = byStore.get(o.source);
    if (prev == null || o.cents < prev) byStore.set(o.source, o.cents);
  }
  if (byStore.size === 0) return null;
  const lowest = Math.min(...byStore.values());
  // 2.5% under, rounded down to a whole cent, and at least one cent under the lowest store price
  const cents = Math.min(lowest - 1, Math.floor(lowest * BELOW_LOWEST));
  if (cents <= 0) return null;
  return { cents, n: byStore.size };
}
