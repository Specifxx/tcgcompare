// Every public page reads these committed files, never the database (the Rift
// Compare PUBLIC_DATA_MODE=files lesson, made the only mode here). They ship
// with the deployment (next.config.js outputFileTracingIncludes) and are read
// once per server instance.
import { lineById, lineOfSet } from "./lines";
import fs from "node:fs";
import path from "node:path";
import { isPreorder } from "./preorders";
import { ownPreorder, withOwnRelease } from "./product-releases";
import type { Catalog, EbayPick, Market, Meta, Offer, PriceEntry, Product, SetInfo } from "./site-types";
import { CURRENCY } from "./site-types";
import { readSetPrices, readSummary, type SummaryEntry } from "./price-store";
import { decodeOffer } from "./offer-codec";
import { isEbayOffer } from "./price-store";
import { referenceCents } from "./import/tcgcsv";
import type { Series } from "./series";
import type { HotInput } from "./hot100";
import { GOOGLE_CORE_ONLY } from "./google-core";
import { INDEX_HISTORY_DAYS, INDEX_MIN_OFFERS, cardIndexable, earnsIndex, isFresh, SISTER_RANKED_LINES, type IndexSignals } from "./indexing";
import type { Listing } from "./robots-meta";
import { SITE } from "@/site.config";

const DIR = path.join(process.cwd(), "data");

function read<T>(rel: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, rel), "utf8")) as T;
  } catch {
    return fallback;
  }
}

/** A sealed-only site (SITE.sealedOnly) never shows a single card, even from a catalogue written before the import
 *  dropped them: cards are left out here and each set's count is its sealed products. */
/** A single card that TCGplayer files in a set's sealed group (2026-11-06: "Blue-Eyes White Dragon (Secret Rare)" from
 *  the 25th Anniversary Ultimate Kaiba Set, $419.95 on /sealed): it carries a rarity or a monster's stats. */
export function isLooseSingle(p: Product): boolean {
  if (p.kind !== "sealed") return false;
  if (p.rarity) return true;
  const a = p.attrs ?? {};
  return ["Attack", "Defense", "Card Type", "MonsterType", "Attribute"].some((k) => k in a);
}

export function sealedOnlyCatalog(c: Catalog, on = !!SITE.sealedOnly): Catalog {
  if (!on || !c.products.some((p) => p.kind === "card" || isLooseSingle(p))) return c;
  const products = c.products.filter((p) => p.kind === "sealed" && !isLooseSingle(p));
  const count = new Map<number, number>();
  for (const p of products) count.set(p.setId, (count.get(p.setId) ?? 0) + 1);
  return { ...c, products, sets: c.sets.map((s) => ({ ...s, productCount: count.get(s.id) ?? 0 })) };
}

let cache: {
  catalog: Catalog;
  summary: Record<string, SummaryEntry>;
  meta: Meta | null;
  picks: EbayPick[];
  bySlug: Map<string, Product>;
  byId: Map<number, Product>;
  setBySlug: Map<string, SetInfo>;
  setById: Map<number, SetInfo>;
} | null = null;

function load() {
  if (cache) return cache;
  const catalog = sealedOnlyCatalog(read<Catalog>("public/catalog.json", { generatedAt: "", sets: [], products: [] }));
  cache = {
    catalog,
    summary: readSummary(),
    meta: read<Meta | null>("public/meta.json", null),
    // The eBay picks banner is not used on TCG Prices: eBay prices show only on each product's pinned eBay row (2026-12-09).
    picks: [] as EbayPick[],
    bySlug: new Map(catalog.products.map((p) => [p.slug, p])),
    byId: new Map(catalog.products.map((p) => [p.id, p])),
    setBySlug: new Map(catalog.sets.map((s) => [s.slug, s])),
    setById: new Map(catalog.sets.map((s) => [s.id, s])),
  };
  return cache;
}

export const sets = () => load().catalog.sets;
export const products = () => load().catalog.products;
export const meta = () => load().meta;
export const ebayPicks = () => load().picks;
export const productBySlug = (slug: string) => load().bySlug.get(slug) ?? null;

let looseSingles: Map<string, number> | null = null;
/** The set id of a single card that was filed as sealed and is no longer listed (a redirect, never a 404). */
export function looseSingleSetId(slug: string): number | null {
  if (!looseSingles) {
    const raw = read<Catalog>("public/catalog.json", { generatedAt: "", sets: [], products: [] });
    looseSingles = new Map(raw.products.filter(isLooseSingle).map((p) => [p.slug, p.setId]));
  }
  return looseSingles.get(slug) ?? null;
}
export const productById = (id: number) => load().byId.get(id) ?? null;
export const setBySlug = (slug: string) => load().setBySlug.get(slug) ?? null;
export const setById = (id: number) => load().setById.get(id) ?? null;
/** The product's set with the product's own release day over the set's (lib/product-releases.ts): ask this, not setById, whether a
 *  product is a pre-order. Which pages Google sees still goes by the set. */
export const releaseSetOf = (p: Product): SetInfo | null => withOwnRelease(p, setById(p.setId));

const EMPTY: PriceEntry = { tcg: {}, offers: [], change7d: null, change30d: null };
// Full offers live in one file per set, loaded only by pages that show them.
const shards = new Map<number, Record<string, PriceEntry>>();
export function priceOf(id: number): PriceEntry {
  const p = productById(id);
  if (!p) return EMPTY;
  if (!shards.has(p.setId)) shards.set(p.setId, readSetPrices(p.setId));
  const e = shards.get(p.setId)![id] ?? EMPTY;
  // A product whose set is not out yet cannot be "in stock": every store selling it is taking pre-orders (2026-11-06:
  // the Skybox row of a box out 13 November showed as a plain in-stock price).
  const set = releaseSetOf(p);
  if (!set || !isPreorder(set) || !e.offers.some((o) => o.inStock && !o.preorder && o.source !== "tcgplayer" && o.source !== "ebay")) return e;
  return { ...e, offers: e.offers.map((o) => (o.inStock && o.source !== "tcgplayer" && o.source !== "ebay" ? { ...o, preorder: true } : o)) };
}

export interface Summary {
  tcg: PriceEntry["tcg"];
  change7d: number | null;
  change30d: number | null;
  inStockSources: number;
  listedSources: number;
  /** Cheapest in-stock offer per market, plus TCGplayer. */
  best: Offer[];
  /** Cheapest in-stock eBay listing per market (ad strips only, never a price claim). */
  ebay: Offer[];
}
const EMPTY_SUMMARY: Summary = { tcg: {}, change7d: null, change30d: null, inStockSources: 0, listedSources: 0, best: [], ebay: [] };
const decoded = new Map<number, Summary>();
/** Everything a list page needs, without loading the per-set shards. */
export function summaryOf(id: number): Summary {
  const hit = decoded.get(id);
  if (hit) return hit;
  const e = load().summary[id];
  if (!e) return EMPTY_SUMMARY;
  const s: Summary = { tcg: e.t, change7d: e.c7, change30d: e.c30, inStockSources: e.n, listedSources: e.l ?? e.n, best: e.b.map(decodeOffer).filter((o): o is Offer => !!o && !isEbayOffer(o) && o.source !== "amazon"), ebay: (e.e ?? []).map(decodeOffer).filter((o): o is Offer => !!o && isEbayOffer(o)) };
  decoded.set(id, s);
  return s;
}
/** The featuring floor (SITE.featureMinCents) and whether a product clears it: front-page placements only, never a listing. */
export const featureMin = (): number => SITE.featureMinCents ?? 0;
export const worthFeaturing = (id: number): boolean => (refCents(id) ?? 0) >= featureMin();
export const refCents = (id: number): number | null => referenceCents(summaryOf(id).tcg);

/** The cheapest in-stock store price per market (data/store-lows, recorded by the daily import): the chart's local line. */
export function storeLowsOf(p: Product): Record<string, Series> {
  const h = read<Record<string, Record<string, Series>>>(`store-lows/${p.setId}.json`, {});
  return h[p.id] ?? {};
}

/** The last day the price data covers (days since 1970), from the import's own time: the history chart's right edge. */
export function historyThrough(): number {
  const at = Date.parse(meta()?.updatedAt ?? "");
  return Math.floor((Number.isFinite(at) ? at : Date.now()) / 86_400_000);
}

export function historyOf(p: Product): Series {
  const h = read<Record<string, Series>>(`history/${p.setId}.json`, {});
  return h[p.id] ?? [];
}

/** Every product with its price history for the weekly Hot 100 (lib/hot100.ts): one history file read per set. */
export function hotInputs(): HotInput<Product>[] {
  const bySet = new Map<number, Record<string, Series>>();
  return products().map((p) => {
    if (!bySet.has(p.setId)) bySet.set(p.setId, read<Record<string, Series>>(`history/${p.setId}.json`, {}));
    return { item: p, series: bySet.get(p.setId)![p.id] };
  });
}

let restoredSlugs: Set<string> | null = null;
let restoredSetSlugs: Set<string> | null = null;
function restored(): Set<string> {
  if (!restoredSlugs) restoredSlugs = new Set(read<{ slugs?: string[] }>("gsc/restore.json", {}).slugs ?? []);
  return restoredSlugs;
}
/** Set pages Search Console showed demand for while noindexed (the impression guard, scripts/gsc-weekly.ts, 2026-12-14). */
function restoredSets(): Set<string> {
  if (!restoredSetSlugs) restoredSetSlugs = new Set(read<{ sets?: string[] }>("gsc/restore.json", {}).sets ?? []);
  return restoredSetSlugs;
}

/** What the index gate (lib/indexing.ts) reads about a product: store offers that are in stock, priced and read recently, its recent history days, and whether the catalogue itself is fresh. */
export function indexSignals(p: Product, now = Date.now()): IndexSignals {
  const m = meta();
  const fresh = isFresh(m?.updatedAt, now);
  const offers = priceOf(p.id).offers;
  const stores = new Set<string>();
  for (const o of offers) {
    if (o.source === "ebay" || o.source === "amazon" || o.source === "tcgplayer" || !o.inStock || !(o.cents > 0)) continue;
    // A store read more than 14 days ago no longer counts (a store the import stopped reading keeps no rows past 72 hours anyway).
    const at = m?.stores?.[o.source]?.at ?? m?.updatedAt;
    if (isFresh(at, now)) stores.add(`${o.market}:${o.source}`);
  }
  const since = Math.floor(now / 86_400_000) - INDEX_HISTORY_DAYS;
  const historyPoints = new Set(historyOf(p).filter(([d]) => d >= since).map(([d]) => d)).size;
  // A page Search Console showed demand for before it was noindexed comes back (scripts/gsc-weekly.ts, data/gsc/restore.json).
  if (restored().has(p.slug) && p.sealedType !== "Insert") return { storeOffers: INDEX_MIN_OFFERS, historyPoints: 0, anyPrice: true, tcgPrice: refCents(p.id) != null, searchShown: true, fresh: true };
  const ref = refCents(p.id) != null;
  return { storeOffers: stores.size, historyPoints, anyPrice: offers.some((o) => o.cents > 0) || ref, tcgPrice: ref, fresh };
}

/** The fewest indexable sealed products a set page needs to be indexed itself (DECISIONS.md 2026-11-30). */
export const SET_INDEX_MIN = 2;

/**
 * A set page asks to be indexed (and goes in the sitemap) only when SET_INDEX_MIN or more of its sealed products do
 * (lib/indexing.ts cardIndexable). A set with none is a list of noindex pages; a set with one repeats that one product
 * page. Either stays live and followed, out of the index (Google's core update guidance on thin and scaled pages;
 * DECISIONS.md 2026-11-30, "Set pages follow their products", first proposed in #116 on 2026-11-19).
 */
export function setIndexable(setId: number): boolean {
  const set = setById(setId);
  // The impression guard (2026-12-14): a set page Google already shows stays indexed, unless a sister site owns its game.
  if (set && restoredSets().has(set.slug) && !(set.line && SISTER_RANKED_LINES.has(set.line))) return true;
  return productsInSet(setId).filter((p) => p.kind === "sealed" && cardIndexable(p, indexSignals(p), set)).length >= SET_INDEX_MIN;
}

/** Is the set page shown to Google? Not since 2026-12-27 (google-core.ts): a set here has about one booster box, so its page repeated that
 *  product's. A set Search Console already shows people stays. */
export function setInGoogle(setId: number): boolean {
  return setIndexable(setId) && (!GOOGLE_CORE_ONLY || restoredSets().has(setById(setId)?.slug ?? ""));
}

/** Who a set page asks to list it (2026-12-22): a sister site's game, and a page outside the Google core, is held back from Google alone. */
export function setListing(setId: number): Listing {
  if (setInGoogle(setId)) return "everyone";
  if (setIndexable(setId)) return "not-google";
  return productsInSet(setId).filter((p) => p.kind === "sealed" && earnsIndex(p, indexSignals(p))).length >= SET_INDEX_MIN ? "not-google" : "nobody";
}

export function productsInSet(setId: number) {
  return products().filter((p) => p.setId === setId);
}

/** True once the daily imports have a week of history (any product has a
 *  7-day change). Until then movers, rising cards and the monthly report are
 *  empty pages, and the rail does not link them (a new site that advertises six
 *  tools that say "not enough history yet" looks made up). */
export function historyOn(): boolean {
  return Object.values(load().summary).some((e) => e.c7 != null);
}

export function byValue(list: Product[]) {
  return list
    .map((p) => ({ p, v: refCents(p.id) ?? -1 }))
    .sort((a, b) => b.v - a.v)
    .map((x) => x.p);
}

/** Released sets, newest first, that have cards (no promo / token groups first). */
export function mainSets() {
  return sets().filter((s) => s.productCount > 0);
}

export function latestReleasedSet(): SetInfo | null {
  return (
    sets().find((s) =>
      !s.upcoming &&
      (SITE.sealedOnly
        ? productsInSet(s.id).some((p) => p.sealedType === "Booster Box")
        : productsInSet(s.id).filter((p) => p.kind === "card").length > 60),
    ) ?? null
  );
}
export function nextUpcomingSet(): SetInfo | null {
  const up = sets().filter((s) => s.upcoming).sort((a, b) => (a.releasedOn ?? "").localeCompare(b.releasedOn ?? ""));
  return up[0] ?? null;
}

export interface Mover {
  p: Product;
  cents: number;
  change: number;
}
export function movers(days: 7 | 30 = 7, minCents = 200): { up: Mover[]; down: Mover[] } {
  const rows: Mover[] = [];
  for (const p of products()) {
    const e = summaryOf(p.id);
    const c = days === 7 ? e.change7d : e.change30d;
    const cents = refCents(p.id);
    if (c == null || cents == null || cents < minCents) continue;
    rows.push({ p, cents, change: c });
  }
  return {
    up: rows.filter((r) => r.change > 0).sort((a, b) => b.change - a.change).slice(0, 50),
    down: rows.filter((r) => r.change < 0).sort((a, b) => a.change - b.change).slice(0, 50),
  };
}

/** How much less TCGplayer's own row has to ask before a shop's price is no deal: inside a twentieth the two are the same price. */
const SAME_PRICE = 0.95;
/** TCGplayer's own row, which stands in the same price table, asks clearly less than this shop. Then the shop is no deal, however far it is
 *  under the other shops or TCGplayer's market price. The US only: TCGplayer sells in US dollars. DECISIONS.md, 2026-12-23. */
export function tcgplayerBeats(id: number, market: Market, cents: number): boolean {
  if (market !== "US") return false;
  const own = summaryOf(id).best.find((o) => o.source === "tcgplayer" && o.inStock && o.currency === "USD");
  return !!own && own.cents < cents * SAME_PRICE;
}

export interface Deal {
  p: Product;
  offer: Offer;
  market: number;
  saving: number; // percent below TCGplayer market
}
/** In-stock store/eBay offers below TCGplayer market (USD offers only, so the
 *  comparison is like-for-like). */
/** A store deal inside one market (the seasonal sale pages): the cheapest in-stock store at least
 * 10% under the median of that market's in-stock stores (3+ stores), in that market's own currency,
 * stores only (never eBay, Amazon or TCGplayer). Biggest saving × value first, one row per product. */
export interface StoreDeal {
  p: Product;
  offer: Offer;
  median: number;
  stores: number;
  saving: number; // percent below the median store
}
export function storeDealsIn(m: Market, limit = 24, kind?: Product["kind"]): StoreDeal[] {
  const out: StoreDeal[] = [];
  const cur = CURRENCY[m];
  for (const p of products()) {
    if (kind && p.kind !== kind) continue;
    const sm = summaryOf(p.id);
    if (sm.inStockSources < 3 || !sm.best.some((o) => o.market === m && o.source !== "tcgplayer")) continue;
    const cheapest = new Map<string, Offer>();
    for (const o of priceOf(p.id).offers) {
      if (o.market !== m || o.currency !== cur || !o.inStock || o.preorder) continue;
      if (o.source === "ebay" || o.source === "amazon" || o.source === "tcgplayer") continue;
      const had = cheapest.get(o.source);
      if (!had || o.cents < had.cents) cheapest.set(o.source, o);
    }
    if (cheapest.size < 3) continue;
    const list = [...cheapest.values()].sort((a, b) => a.cents - b.cents);
    const c = list.map((o) => o.cents);
    const mid = c.length >> 1;
    const median = c.length % 2 ? c[mid] : Math.round((c[mid - 1] + c[mid]) / 2);
    if (median < 500) continue;
    const saving = Math.round((1 - list[0].cents / median) * 100);
    // Over 45% under the middle store is far likelier a wrong match (a single pack, another language) than a sale.
    if (saving >= 10 && saving <= 45 && !tcgplayerBeats(p.id, m, list[0].cents)) out.push({ p, offer: list[0], median, stores: list.length, saving });
  }
  return out.sort((a, b) => b.median * b.saving - a.median * a.saving).slice(0, limit);
}

export function deals(limit = 40): Deal[] {
  const out: Deal[] = [];
  for (const p of products()) {
    const market = refCents(p.id);
    if (!market || market < Math.max(500, featureMin()) || ownPreorder(p.id)) continue;
    const sm = summaryOf(p.id);
    for (const o of sm.best) {
      // Stores only: an eBay listing is an ad in its own row, never "today's deal" (a
      // $750 eBay copy "50% under" a $1,488 card is a different card or a damaged one).
      if (o.source === "tcgplayer" || o.source === "ebay" || !o.inStock || o.currency !== "USD") continue;
      if (o.printing && o.printing !== "Normal" && sm.tcg.Normal) continue;
      const saving = Math.round((1 - o.cents / market) * 100);
      if (saving >= 8 && saving <= 60 && !tcgplayerBeats(p.id, o.market, o.cents)) out.push({ p, offer: o, market, saving });
    }
  }
  return out.sort((a, b) => b.market * b.saving - a.market * a.saving).slice(0, limit);
}

/** Where a page about a set with no sealed product sends visitors: its game's hub on a multi-game site, else /sealed. */
export function gameHubOfSet(setSlug: string): string {
  const l = lineOfSet(setBySlug(setSlug));
  return l ? `/games/${l.slug}` : "/sealed";
}

/** A game's hub by its SITE.lines id, or null for an id the site does not know. */
export function gameHubOfLine(lineId: string): string | null {
  const l = lineById(lineId);
  return l ? `/games/${l.slug}` : null;
}
