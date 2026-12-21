// "IS THIS A GOOD PRICE?" FOR ONE PRODUCT (owner, 2026-12-21: build the top growth ideas; brief: pick a product, type a price, get a
// verdict against the cheapest in-stock store, cheaper stores listed, paid rows pinned, every store shown, no eBay calls, nothing
// stored, the top 200 products, indexable and citable). One page per product at /tools/is-this-a-good-price/<slug>; the verdict is
// lib/link-check.ts priceVerdict, the same words the link checker uses. Pure: the page, the checker island and the tests share it.
import type { Market, Offer } from "./site-types";
import { orderable } from "./product-page";
import { medianCents } from "./link-check";

export const GOOD_PRICE_PATH = "/tools/is-this-a-good-price";
/** How many products get an indexable checker page and a sitemap line (the brief: the top 200, most likely to earn first). */
export const GOOD_PRICE_TOP = 200;
/** A product needs this many stores with it in stock (any one market) to be worth a checker page in Google. */
export const GOOD_PRICE_MIN_STORES = 2;

export const goodPricePath = (slug: string) => `${GOOD_PRICE_PATH}/${slug}`;

/** Never a store here, as on every price claim of this site: eBay and TCGplayer are labelled Ad rows, Amazon's row is a live API price or an estimate. */
const NOT_A_STORE = new Set(["ebay", "tcgplayer", "amazon"]);
export const isStoreOffer = (o: Pick<Offer, "source">) => !NOT_A_STORE.has(o.source);

/** In stock now (not a pre-order, not stale, a real price). */
const buyableNow = (o: Offer) => orderable(o) && !o.preorder;

/** Each source's cheapest offer: a store listing a box twice (two printings, two pages) is one store. */
function cheapestPerSource(offers: Offer[]): Offer[] {
  const best = new Map<string, Offer>();
  for (const o of offers) {
    const b = best.get(o.source);
    if (!b || o.cents < b.cents) best.set(o.source, o);
  }
  return [...best.values()].sort((a, b) => a.cents - b.cents);
}

export interface MarketFacts {
  market: Market;
  currency: string;
  /** The cheapest in-stock store price, its store key, or null when no store has it in stock. */
  cheapestCents: number | null;
  cheapestSource: string | null;
  /** The middle in-stock store price (one per store); null under two stores. */
  medianCents: number | null;
  inStockStores: number;
  listedStores: number;
}

/** One market's store figures for a product: the inputs of priceVerdict. Stores only, in the market's own currency, before shipping. */
export function marketFacts(offers: Offer[], market: Market, currency: string): MarketFacts {
  const local = offers.filter((o) => o.market === market && isStoreOffer(o));
  const now = cheapestPerSource(local.filter((o) => buyableNow(o) && o.currency === currency));
  return {
    market,
    currency,
    cheapestCents: now[0]?.cents ?? null,
    cheapestSource: now[0]?.source ?? null,
    medianCents: now.length >= 2 ? medianCents(now.map((o) => o.cents)) : null,
    inStockStores: now.length,
    listedStores: new Set(local.map((o) => o.source)).size,
  };
}

export interface PriceBands {
  /** At or under this is the best price (the cheapest store, within 1%). */
  bestTo: number;
  /** Between bestTo and this is a fair price (under what most stores ask). */
  fairUnder: number | null;
  /** About this is typical (the median, within 3%). */
  typical: number | null;
  /** Above this you can pay less. */
  highOver: number;
}

/**
 * The verdict's thresholds as figures, for the page's own words and its table (the same rules as priceVerdict: the cheapest within 1%
 * is the best price, within 3% of the median typical, under it fair, above it high). Null when no store has it in stock.
 */
export function priceBands(f: MarketFacts): PriceBands | null {
  const c = f.cheapestCents;
  if (c == null) return null;
  const bestTo = Math.floor(c * 1.01);
  const med = f.medianCents;
  if (med == null || f.inStockStores < 2 || med <= c) return { bestTo, fairUnder: null, typical: null, highOver: bestTo };
  // When the median sits within a few percent of the cheapest there is no "fair" band between the two: best, then typical.
  const fair = Math.ceil(med * 0.97);
  return { bestTo, fairUnder: fair > bestTo ? fair : null, typical: med, highOver: Math.max(bestTo, Math.floor(med * 1.03)) };
}

/**
 * The rows that beat a typed price in one market, for the checker's "cheaper right now" list: the paid rows (eBay, TCGplayer) first,
 * labelled Ad by the caller, then every store, cheapest first. In stock now only; Amazon never (its row is not a price we claim here).
 * Every store is listed: a price comparison never hides a cheaper store.
 */
export function cheaperRows(offers: Offer[], market: Market, priceCents: number): Offer[] {
  const local = offers.filter((o) => o.market === market && o.source !== "amazon" && buyableNow(o) && o.cents < priceCents);
  const rows = cheapestPerSource(local);
  const paid = rows.filter((o) => !isStoreOffer(o)).sort((a, b) => (a.source === "ebay" ? -1 : b.source === "ebay" ? 1 : 0));
  return [...paid, ...rows.filter(isStoreOffer)];
}

/** A typed price, read: "$129.99", "129,99", "1,299" → cents; null when it is not a price. */
export function parsePrice(input: string): number | null {
  const s = input.trim().replace(/[^\d.,]/g, "");
  if (!s) return null;
  const decimalComma = s.includes(",") && (s.includes(".") ? s.lastIndexOf(",") > s.lastIndexOf(".") : /,\d{2}$/.test(s));
  const n = Number(decimalComma ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? Math.round(n * 100) : null;
}

export interface TopCandidate {
  slug: string;
  /** Stores with it in stock now, any market. */
  inStockStores: number;
  /** cardIndexable on the product page: a checker page is never in Google when its product page is not. */
  indexable: boolean;
}

/** The checker's top list, from products already ranked most-likely-to-earn first: indexable, 2+ stores in stock, at most `n`. */
export function topForChecker<T extends TopCandidate>(ranked: readonly T[], n = GOOD_PRICE_TOP): T[] {
  return ranked.filter((c) => c.indexable && c.inStockStores >= GOOD_PRICE_MIN_STORES).slice(0, n);
}
