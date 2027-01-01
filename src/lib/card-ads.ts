// The card ad strips (owner, 2026-10-28: "more TCGplayer ads and more eBay
// ads", like the eBay banner of real cards that earns on Rift Compare). Each
// tile is a real product with its own photo and a real price from today's
// import: the cheapest live eBay Buy It Now in a market, or TCGplayer's market
// price. No extra eBay calls (the listings are the import's own results, kept
// in summary.json's `e`), no hosted creatives, nothing that can expire.
//
// Ads, not price claims: a tile never feeds a "cheapest" line, a sort or
// structured data, and the strips sit below the price comparison, never
// between a visitor and the price rows.
import { heldEbay, type HeldEbay } from "./ebay-turn";
import { adGameOrder, freshDemand, OWN_CLICK, type AdDemand, type Pace } from "@/lib/ad-games";
import networkFile from "../../data/ad-demand.json";
import { AD_CASE_MAX, adKind, gameLineup, siteLineup, type AdItem } from "@/lib/ad-lineup";
import { isBig } from "@/lib/big-ticket";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ebayQueryOf, lineById, lineBySlug, tcgplayerSlugOf } from "@/lib/lines";
import { amazonItemUrl } from "./affiliate";
import { SITE } from "@/site.config";
import type { Market, Offer, Product, SetInfo } from "./site-types";
import { productBySlug, products, refCents, setBySlug, sets, summaryOf } from "./data";
import { imageAt } from "./image";
import { shortName } from "./names";
import { HOME_DEMAND, productFacts } from "./home-demand";
import { CLICK_WEIGHT, demandOf, rankItems } from "./home-rank";

export interface AdTile {
  id: number;
  /** The set it belongs to, so a set's own page can lead with its own products. */
  setId?: number;
  /** Its game (SITE.lines id), so a game's pages can lead with that game (lib/ad-lineup.ts). */
  line?: string;
  slug: string;
  name: string;
  image: string | null;
  cents: number;
  currency: string;
  url: string;
  /** TCGplayer's market price (USD cents), the tile's "Market" line. */
  ref: number | null;
  /** The same product on eBay, for eBay's turn in the side rails and the strip under the title (lib/ebay-turn.ts). */
  eb?: HeldEbay;
}

export interface CardAds {
  /** Per eBay market; the strip falls back to eBay US where a market is thin. */
  ebay: Partial<Record<Market, AdTile[]>>;
  tcgplayer: AdTile[];
  /** Products with a real ASIN on amazon.com (data/amazon/asins-US.json), only when the scope asks (the card page). No price: Amazon's licence. */
  amazon?: AdTile[];
}

export interface AdScope {
  setId?: number;
  kind?: "card" | "sealed";
  /** The product the page is about (its own listings are above already). */
  exclude?: number;
  limit?: number;
  /** Also pick the Amazon strip (card page only: never the quick view or the rails). */
  amazon?: boolean;
  /** Top a thin set up with the newest sets' cards, so a small set still gets a full strip. */
  fill?: boolean;
  /** Multi-game sites (SITE.lines): only this game's products; a set's top-up stays in its game. */
  line?: string;
  /** TCGplayer tiles carry its lowest listing (the quick view's "live listings"), not its market price. */
  listing?: boolean;
  /** Only these sets (filled from `line` by cardAds). */
  setIds?: number[];
}

export interface AdRow {
  p: Product;
  ref: number | null;
  ebay: Offer[];
  tcgplayer: Offer | null;
  /** The product's amazon.com ASIN when the daily import found one. */
  asin?: string | null;
  /** Position among released sets, newest first (0–2 lead the site-wide strips). */
  setRank: number;
}

/** eBay item links keep only the item path; /go re-tags them (customid, campid). */
export function cleanEbayUrl(url: string): string {
  try {
    const u = new URL(url);
    const m = u.pathname.match(/^\/itm\/(?:[^/]+\/)?(\d+)/);
    return m ? `${u.origin}/itm/${m[1]}` : url;
  } catch {
    return url;
  }
}

const tile = (p: Product, o: Offer, ref: number | null, url = o.url): AdTile => ({
  id: p.id,
  setId: p.setId,
  slug: p.slug,
  name: shortName(p.name),
  image: imageAt(p.image, "200w"),
  cents: o.cents,
  currency: o.currency,
  url,
  ref,
});

/** Pure selection (tests/card-ads.test.ts): newest sets first, then value. */
export function selectCardAds(rows: AdRow[], scope: AdScope = {}): CardAds {
  const limit = scope.limit ?? 10;
  const pool = rows
    .filter((r) => r.p.image && r.p.id !== scope.exclude && (!scope.kind || r.p.kind === scope.kind) && (scope.setId == null || r.p.setId === scope.setId) && (scope.setIds == null || scope.setIds.includes(r.p.setId)))
    .filter((r) => r.p.sealedType !== "Insert")
    .sort((a, b) => (scope.setId == null ? Number(a.setRank > 2) - Number(b.setRank > 2) : 0) || (b.ref ?? 0) - (a.ref ?? 0));
  const ebay: Partial<Record<Market, AdTile[]>> = {};
  for (const r of pool) {
    for (const o of r.ebay) {
      const list = (ebay[o.market] ??= []);
      if (list.length < limit) list.push(tile(r.p, o, r.ref, cleanEbayUrl(o.url)));
    }
  }
  const tcgplayer = pool
    .filter((r) => r.tcgplayer && (r.ref ?? 0) >= 100)
    .slice(0, limit)
    .map((r) => ({ ...tile(r.p, scope.listing ? r.tcgplayer! : { ...r.tcgplayer!, cents: r.ref ?? r.tcgplayer!.cents }, r.ref), eb: heldEbay(r.ebay) }));
  const amazon = scope.amazon
    ? pool
        .filter((r) => r.asin && amazonItemUrl(r.asin, "US"))
        .slice(0, limit)
        .map((r) => ({ id: r.p.id, slug: r.p.slug, name: shortName(r.p.name), image: imageAt(r.p.image, "200w"), cents: 0, currency: "USD", url: amazonItemUrl(r.asin!, "US")!, ref: r.ref }))
    : undefined;
  return amazon ? { ebay, tcgplayer, amazon } : { ebay, tcgplayer };
}

/** Each list of `a`, filled to `limit` from `b` (no product twice). */
export function topUp(a: CardAds, b: CardAds, limit: number): CardAds {
  const fill = (x: AdTile[] = [], y: AdTile[] = []) => [...x, ...y.filter((t) => !x.some((s) => s.id === t.id))].slice(0, limit);
  const ebay: Partial<Record<Market, AdTile[]>> = {};
  for (const m of new Set([...Object.keys(a.ebay), ...Object.keys(b.ebay)]) as Set<Market>) ebay[m] = fill(a.ebay[m], b.ebay[m]);
  return a.amazon || b.amazon ? { ebay, tcgplayer: fill(a.tcgplayer, b.tcgplayer), amazon: fill(a.amazon, b.amazon) } : { ebay, tcgplayer: fill(a.tcgplayer, b.tcgplayer) };
}

let usAsins: Record<string, { asin: string | null }> | null = null;
function usAsin(id: number): string | null {
  if (!usAsins) {
    try {
      usAsins = JSON.parse(readFileSync(path.join(process.cwd(), "data", "amazon", "asins-US.json"), "utf8"));
    } catch {
      usAsins = {};
    }
  }
  return usAsins?.[String(id)]?.asin ?? null;
}

let rowsMemo: AdRow[] | null = null;
function rows(): AdRow[] {
  if (rowsMemo) return rowsMemo;
  const withProducts = new Set(products().map((p) => p.setId));
  const rank = new Map(sets().filter((s) => !s.upcoming && withProducts.has(s.id)).map((s, i) => [s.id, i]));
  rowsMemo = products().map((p) => {
    const s = summaryOf(p.id);
    return {
      p,
      ref: refCents(p.id),
      ebay: s.ebay.filter((o) => o.inStock),
      tcgplayer: s.best.find((o) => o.source === "tcgplayer" && o.inStock) ?? null,
      asin: usAsin(p.id),
      setRank: rank.get(p.setId) ?? 99,
    };
  });
  return rowsMemo;
}

const memo = new Map<string, CardAds>();
/** The strips' tiles for a page (memoised per scope for the server instance). */
export function cardAds(scope: AdScope = {}): CardAds {
  const key = JSON.stringify(scope);
  const hit = memo.get(key);
  if (hit) return hit;
  // A set's strip on a multi-game site tops up from its own game only.
  const line = scope.line ?? (scope.setId != null ? sets().find((s) => s.id === scope.setId)?.line : undefined);
  if (line && !scope.setIds) scope = { ...scope, line, setIds: sets().filter((s) => s.line === line).map((s) => s.id) };
  let ads = selectCardAds(rows(), scope);
  if (scope.fill && scope.setId != null) ads = topUp(ads, selectCardAds(rows(), { kind: scope.kind, exclude: scope.exclude, limit: scope.limit, setIds: scope.setIds, amazon: scope.amazon }), scope.limit ?? 10);
  memo.set(key, ads);
  return ads;
}

const NETWORK = networkFile as unknown as AdDemand;
/** The games the site-wide ads show today, most wanted first (lib/ad-games.ts). */
let gamesMemo: string[] | null = null;
export function adGames(): string[] {
  if (gamesMemo) return gamesMemo;
  const game = new Map(sets().map((s) => [s.id, s.line ?? ""]));
  const own: Record<string, Pace> = {};
  for (const [slug, [d28, d7]] of Object.entries(HOME_DEMAND.clicks ?? {})) {
    const g = game.get(productBySlug(slug)?.setId ?? -1);
    if (g) own[g] = [(own[g]?.[0] ?? 0) + d28, (own[g]?.[1] ?? 0) + d7];
  }
  return (gamesMemo = adGameOrder({ network: NETWORK, own, fallback: SITE.adGames ?? [], now: Date.now() }));
}

const popOf = (r: AdRow) => {
  const [views, clicks] = demandOf(productFacts(r.p), HOME_DEMAND);
  return views + clicks * CLICK_WEIGHT;
};
let lineMemo: Map<number, string> | null = null;
const lineOf = (r: AdRow): string => (lineMemo ??= new Map(sets().map((s) => [s.id, s.line ?? ""]))).get(r.p.setId) ?? "";
/** What the single-game site's visitors clicked of this set, in popOf's unit. */
const setPopOf = (r: AdRow): number => {
  const c = freshDemand(NETWORK, Date.now()) ? NETWORK.sets?.[lineOf(r)]?.[r.p.setId] : undefined;
  return c ? ((c[0] + c[1]) * CLICK_WEIGHT) / OWN_CLICK : 0;
};
const adItem = (r: AdRow): AdItem => ({ line: lineOf(r), set: String(r.p.setId), name: r.p.name, pop: popOf(r), setPop: setPopOf(r), cents: r.ref ?? 0 });
/** Sealed with TCGplayer's own in-stock row and market price: what a side rail or strip tile needs. */
const tileable = (r: AdRow) => !!r.tcgplayer && (r.ref ?? 0) >= 100;
const adTile = (r: AdRow): AdTile => ({ ...tile(r.p, { ...r.tcgplayer!, cents: r.ref ?? r.tcgplayer!.cents }, r.ref), line: lineOf(r), eb: heldEbay(r.ebay) });

/**
 * The side rails' and the title strip's tiles on every page that is about no one game (owner, 2026-12-31: "Cases first as well. Big ticket
 * items"; "the popular games and Gundam"): lib/ad-lineup.ts, sealed only. Memoised for the server instance.
 */
let railMemo: AdTile[] | null = null;
export function sealedRailAds(limit = 10): CardAds {
  railMemo ??= siteLineup(popularSealed().filter(tileable), adItem, adGames(), 40).map(adTile);
  return { ebay: {}, tcgplayer: railMemo.slice(0, limit) };
}

/** The big ticket cases to lead with (lib/big-ticket.ts): the most popular one of each advertised game, then each game's next. A seller has it today. */
export function bigTicketCases(limit: number): Product[] {
  const big = popularSealed().filter((r) => tileable(r) && isBig(r.ref) && r.ref! <= AD_CASE_MAX && adKind(r.p.name)?.tier === "case");
  return siteLineup(big, adItem, adGames(), limit).map((r) => r.p);
}

/** eBay's held listings for a product, for a client link that decides by the visitor's market and clock (lib/ebay-turn.ts). */
export const heldEbayOf = (id: number) => heldEbay(summaryOf(id).ebay);

/** The strip and the rails on a page about one game, or one set of it: that game's cases and boxes, not another game's. */
export interface PageAds {
  own: AdTile[];
  about: { id?: number; name: string; line: string; game: string; skip?: number };
}
const gameMemo = new Map<string, AdRow[]>();
/** Undefined when the game is not ours or has nothing to show: the page then keeps the site-wide line-up. */
export function pageAds(of: { line?: string | null; setId?: number; skip?: number }, limit = 10): PageAds | undefined {
  const set = of.setId != null ? sets().find((s) => s.id === of.setId) : undefined;
  const line = lineById(of.line ?? set?.line);
  if (!line) return undefined;
  const key = `${line.id}|${set?.id ?? ""}`;
  let rows = gameMemo.get(key);
  if (!rows) {
    rows = gameLineup(popularSealed().filter((r) => tileable(r) && lineOf(r) === line.id), adItem, limit + 1, set ? String(set.id) : undefined);
    gameMemo.set(key, rows);
  }
  const own = rows.filter((r) => r.p.id !== of.skip).slice(0, limit).map(adTile);
  return own.length ? { own, about: { id: set?.id, name: set?.name ?? line.short, line: line.id, game: line.short, skip: of.skip } } : undefined;
}

/** The game a guide is about, read from its product photos; undefined for a guide across games or one with no product of ours. */
export function guideLine(photoIds: readonly number[]): string | undefined {
  const lines = new Set(photoIds.map((id) => rows().find((r) => r.p.id === id)).filter((r) => !!r).map((r) => lineOf(r!)));
  return lines.size === 1 ? [...lines][0] : undefined;
}

/** "See all" destinations: the game (or one set) on eBay and on TCGplayer.
 *  On a multi-game site, a set's own game ("set" given) or one game ("line"). */
export function adSearch(setName?: string | null, set?: Pick<SetInfo, "line"> | null): { ebayQuery: string; tcgplayerUrl: string } {
  const slug = tcgplayerSlugOf(set);
  return {
    ebayQuery: `${ebayQueryOf(set)} ${setName ?? "card"}`.trim(),
    tcgplayerUrl: setName
      ? `https://www.tcgplayer.com/search/${slug}/product?productLineName=${slug}&q=${encodeURIComponent(setName)}&view=grid`
      : `https://www.tcgplayer.com/search/${slug}/product?productLineName=${slug}&view=grid`,
  };
}

/**
 * The takeover test's tiles (lib/takeover.ts, owner 2026-12-12): eBay and TCGplayer lists for one visitor, each in tailored order:
 *   1. the product they are on (or viewed last): its own cheapest eBay listings in their market (eBay US where it has none) and its
 *      TCGplayer listing;
 *   2. the rest of that product's set (or the page's set), sealed, most popular first;
 *   3. the most popular sealed on the site (the rails' order: page views + buy clicks, lib/home-rank.ts).
 * Every link is a ready /go link tagged takeover-ebay / takeover-tcg, so the EPN custom id, the Impact subId and the buy_click all
 * say which partner of the test earned. No new eBay call: the import's own listings.
 */
export interface TakeoverPoolTile {
  key: string;
  src: "ebay" | "tcgplayer";
  /** "game": only when asked (opts.game), the same game's other products before the rest of the site's. */
  from: "page" | "viewed" | "set" | "game" | "hot";
  href: string;
  image: string;
  name: string;
  cents: number;
  currency: string;
  /** When the import read an eBay listing. */
  at?: string;
}

let popMemo: AdRow[] | null = null;
function popularSealed(): AdRow[] {
  // Strict popularity (owner, 2026-12-08): the value order (price, stock, newness) only breaks ties. A stable sort keeps it.
  popMemo ??= rankItems(
    rows().filter((r) => r.p.kind === "sealed" && r.p.image && r.p.sealedType !== "Insert" && (r.tcgplayer || r.ebay.length)),
    (r) => productFacts(r.p),
    HOME_DEMAND,
    { explore: false },
  )
    .map((r) => ({ r, p: popOf(r) }))
    .sort((a, b) => b.p - a.p)
    .map(({ r }) => r);
  return popMemo;
}

/** A home ad's product. eBay's price is a listing's own, `at` when the import read it; TCGplayer's is its market price in US$. */
export interface HomeAdTile {
  id: number;
  name: string;
  image: string;
  cents: number;
  currency: string;
  url: string;
  at?: string;
}
export interface HomeAdPool {
  tcg: HomeAdTile[];
  /** One listing a product, only for markets whose own eBay the import holds listings for. */
  ebay: Partial<Record<Market, HomeAdTile[]>>;
}

/**
 * The home page's ads (components/home/HomeAds.tsx, owner 2026-12-28): the site's line-up, a case and a box from each popular game (owner,
 * 2026-12-31: "Cases first as well"; it was boxes and packs before cases). The import's own listings and prices: no eBay call.
 */
export function homeAds(limit = 10): HomeAdPool {
  const list = siteLineup(popularSealed().filter((r) => (r.ref ?? 0) >= 1000), adItem, adGames(), 60);
  const out: HomeAdPool = { tcg: [], ebay: {} };
  for (const r of list) {
    const base = { id: r.p.id, name: shortName(r.p.name), image: imageAt(r.p.image, "200w") ?? "" };
    if (r.tcgplayer && out.tcg.length < limit) out.tcg.push({ ...base, cents: r.ref!, currency: "USD", url: r.tcgplayer.url });
    const cheapest = new Map<Market, Offer>();
    for (const o of r.ebay) if (o.checkedAt && o.cents < (cheapest.get(o.market)?.cents ?? Infinity)) cheapest.set(o.market, o);
    for (const [m, o] of cheapest) {
      const held = (out.ebay[m] ??= []);
      if (held.length < limit) held.push({ ...base, cents: o.cents, currency: o.currency, url: cleanEbayUrl(o.url), at: o.checkedAt });
    }
  }
  return out;
}

/**
 * The quick view's tiles (owner, 2026-12-28): the product's own set, then its game's most opened sealed products to fill the row. Not
 * cardAds' `fill`, which tops up with the game's dearest: a US$5 pack was followed by an US$8,800 case.
 */
export function quickAds(p: Pick<Product, "id" | "setId" | "kind">, limit = 8): CardAds {
  const line = sets().find((s) => s.id === p.setId)?.line;
  const game = new Set(sets().filter((s) => s.line === line).map((s) => s.id));
  const own = cardAds({ setId: p.setId, kind: p.kind, exclude: p.id, limit, listing: true });
  const more: CardAds = { ebay: {}, tcgplayer: [] };
  for (const r of popularSealed()) {
    if (r.p.id === p.id || r.p.setId === p.setId || !game.has(r.p.setId)) continue;
    for (const o of r.ebay) {
      const list = (more.ebay[o.market] ??= []);
      if (list.length < limit) list.push(tile(r.p, o, r.ref, cleanEbayUrl(o.url)));
    }
    if (r.tcgplayer && more.tcgplayer.length < limit) more.tcgplayer.push(tile(r.p, r.tcgplayer, r.ref));
  }
  return topUp(own, more, limit);
}

export function takeoverPool(
  market: Market,
  goLink: (o: { url: string; source: string; market: string }, productId: number, from: string) => string,
  opts: { product?: string | null; viewed?: boolean; set?: string | null; limit?: number; game?: boolean; line?: string | null } = {},
): { ebay: TakeoverPoolTile[]; tcg: TakeoverPoolTile[] } {
  const limit = opts.limit ?? 8;
  const all = popularSealed();
  const byId = new Map(rows().map((r) => [r.p.id, r]));
  const prod = opts.product ? productBySlug(opts.product) : null;
  const setId = prod?.setId ?? (opts.set ? setBySlug(opts.set)?.id ?? null : null);
  const ordered: { r: AdRow; from: TakeoverPoolTile["from"] }[] = [];
  const seen = new Set<number>();
  const add = (r: AdRow | undefined, from: TakeoverPoolTile["from"]) => {
    if (r && r.p.image && !seen.has(r.p.id)) {
      seen.add(r.p.id);
      ordered.push({ r, from });
    }
  };
  if (prod) add(byId.get(prod.id), opts.viewed ? "viewed" : "page");
  // Cases, then boxes, then the rest (owner, 2026-12-31: "Cases first as well"), in the set, in the game and on the whole site.
  if (setId != null) {
    // The leaderboard has three places: a set's packs wait behind the game's cases and boxes there.
    const inSet = all.filter((r) => r.p.setId === setId && (!opts.game || adKind(r.p.name)));
    for (const r of gameLineup(inSet, adItem, inSet.length, String(setId))) add(r, "set");
  }
  // The leaderboard (lib/leaderboard.ts): a Magic box is no ad for somebody looking at Pokémon.
  if (opts.game) {
    const line = (opts.line && lineBySlug(opts.line)?.id) || sets().find((x) => x.id === setId)?.line;
    const mine = line ? all.filter((r) => lineOf(r) === line) : [];
    for (const r of gameLineup(mine, adItem, mine.length)) add(r, "game");
  }
  for (const r of siteLineup(all, adItem, adGames(), 60)) add(r, "hot");
  for (const r of all) add(r, "hot");

  const ebay: TakeoverPoolTile[] = [];
  const tcg: TakeoverPoolTile[] = [];
  for (const { r, from } of ordered) {
    if (ebay.length < limit && r.ebay.length) {
      const local = r.ebay.filter((o) => o.market === market);
      const pick = (local.length ? local : r.ebay.filter((o) => o.market === "US")).sort((a, b) => a.cents - b.cents);
      // The page's own product may bring two of its listings; every other product one.
      for (const o of pick.slice(0, from === "page" || from === "viewed" ? 2 : 1)) {
        if (ebay.length >= limit) break;
        ebay.push({ key: `e${r.p.id}-${ebay.length}`, src: "ebay", from, href: goLink({ url: cleanEbayUrl(o.url), source: "ebay", market: o.market }, r.p.id, "takeover-ebay"), image: imageAt(r.p.image, "200w") ?? "", name: shortName(r.p.name), cents: o.cents, currency: o.currency, at: o.checkedAt });
      }
    }
    if (tcg.length < limit && r.tcgplayer && (r.ref ?? r.tcgplayer.cents) >= 100) {
      tcg.push({ key: `t${r.p.id}`, src: "tcgplayer", from, href: goLink({ url: r.tcgplayer.url, source: "tcgplayer", market: "US" }, r.p.id, "takeover-tcg"), image: imageAt(r.p.image, "200w") ?? "", name: shortName(r.p.name), cents: r.ref ?? r.tcgplayer.cents, currency: "USD" });
    }
    if (ebay.length >= limit && tcg.length >= limit) break;
  }
  return { ebay: ebay.filter((t) => t.image), tcg: tcg.filter((t) => t.image) };
}
