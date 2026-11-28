// The typical-price estimate on the eBay search row (owner, 2026-11-29: "for all the ones without a price … just put an
// estimated number there"). This site has no eBay keyset and claims no eBay price (lib/no-ebay-prices.ts): the number is OUR
// estimate of what the product usually costs in this market, the median of today's in-stock STORE prices in the market's own
// currency (two or more; never eBay, TCGplayer or Amazon, never converted), rounded UP to a whole unit so it never reads below
// the cheapest store. Fewer than two: no estimate. It is always labelled "Estimate · not eBay's price", never a sort, the
// best price, a deal, an alert, the feed or JSON-LD, and it is never written to data/. Never on an Amazon row: Amazon's
// Associates Program Policies (2(b), April 2026) allow a price on an Amazon product only from Amazon or its API.
import type { Offer } from "./site-types";

const NOT_STORES = new Set(["ebay", "tcgplayer", "amazon"]);

export function typicalStorePrice(offers: readonly Offer[], currency: string): { cents: number; n: number } | null {
  const p = offers
    .filter((o) => o.inStock && !o.preorder && o.cents > 0 && o.currency === currency && !NOT_STORES.has(o.source) && !o.source.startsWith("amazon"))
    .map((o) => o.cents)
    .sort((a, b) => a - b);
  if (p.length < 2) return null;
  const mid = p.length >> 1;
  const median = p.length % 2 ? p[mid] : (p[mid - 1] + p[mid]) / 2;
  return { cents: Math.ceil(median / 100) * 100, n: p.length };
}
