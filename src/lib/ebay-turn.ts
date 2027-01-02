// eBay's turn in the side rails and in the strip under a page's title (owner, 2026-12-30: "get more eBay ads more attention"): the same
// products as TCGplayer's tiles, on eBay. Pure, safe in the browser; no request and no eBay call.
import type { Market, Offer } from "./site-types";

export type EbayHome = "US" | "UK" | "AU" | "CA";
const HOST: Record<EbayHome, string> = { US: "www.ebay.com", UK: "www.ebay.co.uk", AU: "www.ebay.com.au", CA: "www.ebay.ca" };
const MONEY: Record<EbayHome, string> = { US: "USD", UK: "GBP", AU: "AUD", CA: "CAD" };
/** An eBay price is shown for this long after the import read it, as on the product page. */
const FRESH_MS = 26 * 3600_000;

/** The cheapest listing the import holds on each eBay: cents, item number, the minute it was read. Small, because every page carries it. */
export type HeldEbay = Partial<Record<EbayHome, [cents: number, item: string, minute: number]>>;

/** The eBay a market shops on. */
export const ebayHomeOf = (m: Market): EbayHome => (m === "UK" || m === "AU" || m === "CA" ? m : "US");

/** From a product's stored eBay rows. A row with no read time, or in another currency than its own eBay's, is left out. */
export function heldEbay(offers: readonly Offer[]): HeldEbay | undefined {
  const out: HeldEbay = {};
  for (const o of offers) {
    const home = o.market as EbayHome;
    const item = /\/itm\/(?:[^/?#]+\/)?(\d{9,})/.exec(o.url)?.[1];
    const read = o.checkedAt ? Date.parse(o.checkedAt) : NaN;
    if (!HOST[home] || o.currency !== MONEY[home] || !item || !Number.isFinite(read) || !o.inStock || o.stale || !(o.cents > 0)) continue;
    if (!out[home] || o.cents < out[home]![0]) out[home] = [o.cents, item, Math.floor(read / 60_000)];
  }
  return Object.keys(out).length ? out : undefined;
}

/** The tile on the visitor's own eBay: the held listing with its price while it is fresh, otherwise null and the link is a search with no price. */
export function ebayTurn(held: HeldEbay | undefined, market: Market, now: number): { url: string; cents: number; currency: string } | null {
  const home = ebayHomeOf(market);
  const row = held?.[home];
  if (!row || now - row[2] * 60_000 >= FRESH_MS) return null;
  return { url: `https://${HOST[home]}/itm/${row[1]}`, cents: row[0], currency: MONEY[home] };
}

/** The tiles in the order they are dealt, TCGplayer first in every pair (owner, 2027-01-02: "number 1 TCG Player, number 2 would be eBay, and then number 3 would be Amazon"): where only the first of a pair has a
 *  fresh eBay listing, the two swap, so eBay's tile carries a price instead of a search. No other tile moves. */
export function dealPairs<T extends { eb?: HeldEbay }>(tiles: readonly T[], market: Market, now: number): T[] {
  const out = [...tiles];
  for (let i = 0; i + 1 < out.length; i += 2) {
    if (ebayTurn(out[i].eb, market, now) && !ebayTurn(out[i + 1].eb, market, now)) [out[i], out[i + 1]] = [out[i + 1], out[i]];
  }
  return out;
}
