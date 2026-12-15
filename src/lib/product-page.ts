// Pure helpers for the product page (src/app/card/[slug]/page.tsx), kept here so the tests can pin them.
import type { Offer } from "./site-types";

/** Rows that are paid or our own pinned links, never a price we claim in markup: eBay, and Amazon's live price. */
const neverClaimed = (o: Offer) => o.source === "ebay" || o.source === "amazon";

// The import's inStock flag means orderable, which includes pre-orders.
// On unreleased sets this also applies to marketplace listings.
export function productOffers(offers: Offer[], upcoming: boolean): Offer[] {
  return upcoming ? offers.map((o) => o.inStock && !o.stale && !o.preorder ? { ...o, preorder: true } : o) : offers;
}

export function orderable(o: Offer): boolean {
  return o.inStock && !o.stale && Number.isSafeInteger(o.cents) && o.cents > 0;
}

export function storeCounts(offers: Offer[]) {
  const current = offers.filter((o) => orderable(o) && !neverClaimed(o) && o.source !== "tcgplayer");
  const count = (pre: boolean) => new Set(current.filter((o) => !!o.preorder === pre).map((o) => o.source)).size;
  return { available: count(false), preorders: count(true) };
}

/**
 * The offers behind the Product JSON-LD's AggregateOffer: available now or pre-order only, in US dollars, never eBay or Amazon
 * (no structured data carries an eBay price, 2026-11-14). Empty means no Product markup at all.
 */
export function jsonLdOffers(offers: Offer[]): Offer[] {
  const us = offers.filter((o) => orderable(o) && o.market === "US" && o.currency === "USD" && !neverClaimed(o));
  // Never let a cheaper pre-order set the lowPrice for an InStock aggregate.
  const available = us.filter((o) => !o.preorder);
  return available.length ? available : us;
}

/**
 * The price the "Is it worth it?" sentence names: the US market's cheapest in-stock store or TCGplayer price, in
 * US dollars, never eBay or Amazon. Offers come sorted by raw cents across currencies, so the first in-stock row
 * can be a dearer foreign price; this picks within one market. Null leaves the sentence out.
 */
export function usCheapestQuoted(offers: Offer[]): Offer | null {
  let best: Offer | null = null;
  for (const o of offers) {
    if (!orderable(o) || o.preorder || o.market !== "US" || o.currency !== "USD" || neverClaimed(o)) continue;
    if (!best || o.cents < best.cents) best = o;
  }
  return best;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The eBay search for a product: the game's own words lead it unless the name already holds the whole phrase as
 * words ("Starter" does not say "Star Wars Unlimited", and "Pokemon Card 151" does not say "Pokemon Japanese").
 */
export function ebayQueryFor(name: string, gameWords: string): string {
  const words = gameWords.trim();
  if (!words) return name;
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(words)}($|[^\\p{L}\\p{N}])`, "iu").test(name) ? name : `${words} ${name}`.trim();
}
