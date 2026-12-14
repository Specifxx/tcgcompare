// The Booster Box Index (DECISIONS.md "The Booster Box Index", 2026-12-14; owner's card the same day: "Page on TCG Prices,
// then pitch"): what the SAME booster box costs at independent stores in seven markets, one frozen edition a month at
// /booster-box-index/<yyyy-mm>, cut by scripts/box-index-edition.ts. A press and backlink asset, never a shopping surface.
//
// Rules:
// - Same product: one TCGplayer product id, read from this site's committed offers (matched by that id, never by title) and,
//   for New Zealand (no TCG Prices market), from DexCompare's and MTG Compare's offers by the TCGplayer photo id, the rule
//   lib/import/sisters.ts uses for those sisters.
// - Stores only: the cheapest in-stock store price, never a pre-order, a stale row, eBay, TCGplayer or Amazon.
// - A listing whose link names another edition or quantity (half box, 18 packs, case, a foreign language, pre-order) is
//   left out, and a price under 60% or over 167% of the box's own median across the seven markets is treated as a wrong
//   listing. Rules may only refuse.
// - The ONE place this site converts a price (owner, 2026-12-14): the "≈ US$" figures and the index use the ECB reference
//   rates frozen in the edition, always labelled "≈". Never on a product page, a tile, the best price, a deal, the alert
//   feed or JSON-LD; every local price is shown beside its conversion.
// - Frozen: the page reads only the edition file; a correction is a dated line, never a silent edit.
import { CURRENCY as BASE_CURRENCY, type Market } from "./site-types";

export const BOX_INDEX_PATH = "/booster-box-index";
export type BoxMarket = Market | "NZ";
/** Display order: the US is the base (100). */
export const BOX_MARKETS: BoxMarket[] = ["US", "CA", "EU", "SG", "AU", "UK", "NZ"];
export const BOX_CURRENCY: Record<BoxMarket, string> = { ...BASE_CURRENCY, NZ: "NZD" };
export const BOX_MARKET_NAME: Record<BoxMarket, string> = {
  US: "United States", CA: "Canada", EU: "Euro area", SG: "Singapore", AU: "Australia", UK: "United Kingdom", NZ: "New Zealand",
};
/** One national VAT / GST rate, included in shelf prices there (the euro area's varies by country; US and Canadian shelf prices exclude sales tax). */
export const BOX_TAX: Partial<Record<BoxMarket, { rate: number; name: string }>> = {
  UK: { rate: 20, name: "VAT" }, AU: { rate: 10, name: "GST" }, NZ: { rate: 15, name: "GST" }, SG: { rate: 9, name: "GST" },
};
export const GUARD_LOW = 0.6;
export const GUARD_HIGH = 1.67;
/** Words in a listing's link that say it is not the standard box. */
export const OTHER_EDITION =
  /half|18-pack|18er|18-booster|slim|chinese|chinesische|simplified|korean|koreanisch|german|deutsch|french|francais|italian|italiano|spanish|espanol|portugu|pre-?order|preventa|vorverkauf|precommande|case|bundle|lot-of|resealed|opened|damaged|single-pack|sleeved/i;

export interface BoxOfferIn {
  market: BoxMarket;
  currency: string;
  cents: number;
  store: string;
  url: string;
  inStock: boolean;
  preorder?: boolean;
  stale?: boolean;
  printing?: string;
}
export interface BoxIn {
  id: number;
  name: string;
  slug: string | null;
  game: string;
  gameSlug: string;
  set: string;
  releasedOn: string | null;
  offers: readonly BoxOfferIn[];
}
export interface BoxPrice {
  cents: number;
  currency: string;
  store: string;
  /** In-stock store listings that passed the rules in this market. */
  stores: number;
}
export interface Box {
  id: number;
  name: string;
  slug: string | null;
  game: string;
  gameSlug: string;
  set: string;
  prices: Record<BoxMarket, BoxPrice>;
}
export interface BoxEdition {
  v: 1;
  id: string;
  title: string;
  published: string;
  priceDate: string;
  fx: { date: string; source: string; perUsd: Record<string, number> };
  boxes: Box[];
  corrections: { date: string; text: string }[];
}

/** The listing's own handle (the last path segment, without the query). */
const handleOf = (url: string) => (url.split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() ?? "").toLowerCase();

export function offerCounts(o: BoxOfferIn): boolean {
  return (
    o.inStock && !o.preorder && !o.stale && !o.printing && o.cents > 0 && o.currency === BOX_CURRENCY[o.market] && !OTHER_EDITION.test(handleOf(o.url))
  );
}

export const usdOf = (cents: number, currency: string, perUsd: Record<string, number>): number | null => {
  const r = currency === "USD" ? 1 : perUsd[currency];
  return r ? cents / 100 / r : null;
};

export const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** The boxes with a price in every market after the rules, sorted by name. */
export function buildBoxes(input: readonly BoxIn[], priceDate: string, perUsd: Record<string, number>): Box[] {
  const out: Box[] = [];
  for (const b of input) {
    if (!b.releasedOn || b.releasedOn > priceDate) continue;
    const best = new Map<BoxMarket, BoxPrice>();
    for (const o of b.offers) {
      if (!offerCounts(o)) continue;
      const cur = best.get(o.market);
      if (!cur) best.set(o.market, { cents: o.cents, currency: o.currency, store: o.store, stores: 1 });
      else {
        cur.stores++;
        if (o.cents < cur.cents) Object.assign(cur, { cents: o.cents, store: o.store });
      }
    }
    const usd = new Map<BoxMarket, number>();
    for (const [m, p] of best) {
      const u = usdOf(p.cents, p.currency, perUsd);
      if (u != null) usd.set(m, u);
    }
    if (usd.size < BOX_MARKETS.length) continue;
    const mid = median([...usd.values()]);
    if ([...usd.values()].some((u) => u < GUARD_LOW * mid || u > GUARD_HIGH * mid)) continue;
    out.push({
      id: b.id, name: b.name, slug: b.slug, game: b.game, gameSlug: b.gameSlug, set: b.set,
      prices: Object.fromEntries(BOX_MARKETS.map((m) => [m, best.get(m)!])) as Record<BoxMarket, BoxPrice>,
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** US = 100: the median over boxes of each box's ≈ US$ price in the market against its US price. */
export function indexOf(boxes: readonly Box[], m: BoxMarket, perUsd: Record<string, number>): number | null {
  const r = boxes.map((b) => usdOf(b.prices[m].cents, b.prices[m].currency, perUsd)! / usdOf(b.prices.US.cents, "USD", perUsd)!);
  return r.length ? Math.round(1000 * median(r)) / 10 : null;
}

/** The index with the national VAT/GST taken out, or null where there is no single rate. */
export const beforeTax = (index: number, m: BoxMarket): number | null => {
  const t = BOX_TAX[m];
  return t ? Math.round((10 * index) / (1 + t.rate / 100)) / 10 : null;
};

/** The market each box is cheapest / dearest in, counted. */
export function extremes(boxes: readonly Box[], perUsd: Record<string, number>, pick: "low" | "high"): Partial<Record<BoxMarket, number>> {
  const n: Partial<Record<BoxMarket, number>> = {};
  for (const b of boxes) {
    const by = BOX_MARKETS.map((m) => [m, usdOf(b.prices[m].cents, b.prices[m].currency, perUsd)!] as const);
    const [m] = by.reduce((a, c) => ((pick === "low" ? c[1] < a[1] : c[1] > a[1]) ? c : a));
    n[m] = (n[m] ?? 0) + 1;
  }
  return n;
}
