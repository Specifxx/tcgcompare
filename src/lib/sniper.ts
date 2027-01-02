// Sealed Sniper (boardroom move N2, 2026-11-19): restocks and price drops of sealed product of every game in SNIPER_LINES,
// posted to the Compare Empire Discord by scripts/sniper.ts after each import (refresh-prices.yml).
// This file is pure and tested (tests/sniper.test.ts); the script reads the files, checks the store, posts and saves state.
//
// ACCURACY FIRST: a wrong "in stock" post costs the channel its trust.
//   • Candidates come only from our own data: an offer sold out in the last commit and in stock now (lib/restocks.ts), or a
//     market's cheapest in-stock store price down 10%+ on the last commit.
//   • Sanity: headline sealed types only, TCGplayer market of US$25+, and the store's price inside a band of that market
//     (converted for the check only, never shown converted). A price far under market is a wrong match or a scam, not a deal.
//   • Before anything is posted the store's own product (Shopify /products/<handle>.js) is asked once, through
//     polite-http (robots.txt, our User-Agent, a 401/403/429 or challenge stops the store): the variant must be available
//     and its live price must be the one we post. No answer, no post. The post carries that check's time as a Discord
//     timestamp (<t:…:R>), which every reader sees as "N minutes ago", counting up.
//   • Dedupe in data/state/sniper.json: a store's restock of a product once per RESTOCK_COOLDOWN_DAYS, a market's drop once
//     per DROP_COOLDOWN_DAYS unless the price falls a further DROP_REPOST_PCT. At most MAX_POSTS a run, restocks first.
// Links: our product page, tagged utm_source=discord&utm_medium=social&utm_campaign=sealed-sniper; the page's eBay and
// TCGplayer rows carry the affiliate tags (lib/affiliate.ts). No eBay API call, no eBay price.
import { CURRENCY, type Market } from "./site-types";
import { money } from "./format";
import { ebayAffiliateUrl, ebaySearchUrl, subId, tcgplayerAffiliateUrl } from "./affiliate";
import { lineById } from "./lines";

/** The games the Sniper covers (SITE.lines ids): every game one of our sites covers, plus Star Wars: Unlimited and Flesh
 * and Blood (owner, 2026-11-23: "cover all the tcgs we have"). Pokémon Japan stays out: its prices are in yen. */
export const SNIPER_LINES = ["pkm", "op", "rb", "mtg", "lor", "ygo", "gun", "ua", "fw", "dg", "swu", "fab", "cp"] as const;
export const GAME_LABEL: Record<string, string> = {
  pkm: "Pokémon", op: "One Piece", rb: "Riftbound", mtg: "Magic", lor: "Lorcana", ygo: "Yu-Gi-Oh!", gun: "Gundam",
  ua: "Union Arena", fw: "Fusion World", dg: "Digimon", swu: "Star Wars: Unlimited", fab: "Flesh and Blood", cp: "Cyberpunk",
};
/** Headline sealed types only: no loose packs, blisters or prerelease kits. */
export const SNIPER_TYPES = new Set(["Booster Box", "Elite Trainer Box", "Bundle", "Case", "Collection", "Illumineer's Trove", "Commander Deck"]);
export const MIN_MARKET_USD_CENTS = 2500;
/** A restock's price, as a share of TCGplayer's market. At or under market only (owner, 2026-12-08: "quality over
 * quantity"): until then a restock up to 25% OVER market was posted as a deal (a C$329.95 box against a US$186.55 market,
 * 27 Nov). A restock above market is a listing, not a find. */
export const RESTOCK_BAND = [0.6, 1.0] as const;
/** A first pre-order keeps the wider band: an unreleased product's market price is thin and moves late. */
export const PREORDER_BAND = [0.6, 1.25] as const;
/** A drop's new price, as a share of TCGplayer's market. */
export const DROP_BAND = [0.6, 1.05] as const;
export const DROP_MIN_PCT = 10;
export const DROP_MIN_CENTS = 500;
/** Five a run (8 until 2026-12-08): the best five read; sixteen embeds a day were scrolled past. */
export const MAX_POSTS = 5;
/** Restocks a run when there are drops to post too. */
export const MAX_RESTOCKS = 3;
/** One drop a day (owner, 2027-01-02: "stop spammy features that noone is clicking"): the import runs four times a day and
 * each run posted its own five, ~20 finds a day, and 90 drops in a row drew not one reaction. A run posts only when the
 * last post is at least this many hours old; the runs in between record nothing, so the day's post is that run's best. */
export const MIN_HOURS_BETWEEN_DROPS = 20;
/** When the Sniper last posted anything (the newest time in its dedupe state), or null. */
export function lastPostAt(state: SniperState): number | null {
  let last = 0;
  for (const v of Object.values(state.posted)) {
    const t = Date.parse(v.at);
    if (Number.isFinite(t) && t > last) last = t;
  }
  return last || null;
}
/** May this run post? Only when the last post is MIN_HOURS_BETWEEN_DROPS old or there is none. */
export const mayPostNow = (state: SniperState, now: number): boolean => {
  const last = lastPostAt(state);
  return last === null || now - last >= MIN_HOURS_BETWEEN_DROPS * 3_600_000;
};
export const RESTOCK_COOLDOWN_DAYS = 3;
export const DROP_COOLDOWN_DAYS = 7;
export const DROP_REPOST_PCT = 5;
/** The live price may differ from our data by this much (a cent of rounding, a small change); a dearer one is not posted. */
export const LIVE_PRICE_TOLERANCE = 0.02;
export const UTM = "utm_source=discord&utm_medium=social&utm_campaign=sealed-sniper";

export const FLAG: Record<Market, string> = { US: "🇺🇸", UK: "🇬🇧", CA: "🇨🇦", AU: "🇦🇺", EU: "🇪🇺", SG: "🇸🇬" };
export const MARKET_NAME: Record<Market, string> = { US: "US", UK: "UK", CA: "Canadian", AU: "Australian", EU: "European", SG: "Singapore" };

export interface SniperProduct {
  id: number;
  slug: string;
  name: string;
  sealedType: string | null;
  image?: string | null;
  line: string | null;
  /** TCGplayer market, US cents (Normal printing) */
  marketCents: number | null;
  /** TCGplayer's own product page, for the drop's tagged TCGplayer link */
  tcgUrl?: string | null;
}
export interface SniperStore {
  key: string;
  name: string;
  base: string;
  market: Market;
}
/** offer tuple (lib/offer-codec.ts): [source, cents, flags, ref, …]; flags 1 = in stock, 2 = pre-order */
export type Tuple = [string, number, number, string, ...unknown[]];

export type SniperEvent =
  | { kind: "restock"; product: SniperProduct; store: SniperStore; cents: number; ref: string }
  | { kind: "drop"; product: SniperProduct; store: SniperStore; cents: number; ref: string; was: number; pct: number }
  /** the first pre-order in a market: no store we track there listed the product at all on the previous commit */
  | { kind: "preorder"; product: SniperProduct; store: SniperStore; cents: number; ref: string }
  /** a case whose price per box is CASE_MIN_PCT+ under the cheapest in-stock single box of the same set (boxes: from the
   * store's own title, never guessed) */
  | { kind: "case"; product: SniperProduct; store: SniperStore; cents: number; ref: string; boxes: number; box: SniperProduct; boxCents: number; boxStore: SniperStore; pct: number };

/** USD cents of a price in a market's own currency (fx: units per USD), for the sanity band only. */
export const toUsd = (cents: number, market: Market, fx: Record<string, number>): number | null => {
  const r = fx[CURRENCY[market]];
  return r && r > 0 ? cents / r : null;
};

export function eligible(p: SniperProduct | null | undefined): p is SniperProduct {
  return !!p && !!p.line && (SNIPER_LINES as readonly string[]).includes(p.line) && !!p.sealedType && SNIPER_TYPES.has(p.sealedType) && (p.marketCents ?? 0) >= MIN_MARKET_USD_CENTS;
}

export function inBand(cents: number, market: Market, p: SniperProduct, band: readonly [number, number], fx: Record<string, number>): boolean {
  const usd = toUsd(cents, market, fx);
  if (usd == null || !p.marketCents) return false;
  const r = usd / p.marketCents;
  return r >= band[0] && r <= band[1];
}

const plainRef = (ref: string) => ref.split("#")[0];

/** Restocks of this import (lib/restocks.ts events stamped with this run's time) that pass the Sniper's filters. */
export function restockEvents(o: {
  events: readonly { p: number; s: string; c: number; r: string; t: string }[];
  at: string;
  products: ReadonlyMap<number, SniperProduct>;
  stores: ReadonlyMap<string, SniperStore>;
  fx: Record<string, number>;
  /** the current shards' offers, to find the ref with its variant id */
  offers: (pid: number) => readonly Tuple[];
}): SniperEvent[] {
  const out: SniperEvent[] = [];
  for (const e of o.events) {
    if (e.t !== o.at) continue;
    const product = o.products.get(e.p);
    const store = o.stores.get(e.s);
    if (!eligible(product) || !store) continue;
    if (!inBand(e.c, store.market, product, RESTOCK_BAND, o.fx)) continue;
    const t = o.offers(e.p).find((x) => x[0] === e.s && x[2] === 1 && String(x[3]).split("?")[0] === e.r);
    out.push({ kind: "restock", product, store, cents: e.c, ref: t ? plainRef(String(t[3])) : e.r });
  }
  return out;
}

/** The cheapest in-stock (never pre-order) independent-store offer of a product in each market. */
export function cheapestByMarket(tuples: readonly Tuple[], stores: ReadonlyMap<string, SniperStore>): Map<Market, { t: Tuple; store: SniperStore }> {
  const best = new Map<Market, { t: Tuple; store: SniperStore }>();
  for (const t of tuples) {
    if (t[2] !== 1 || !(t[1] > 0)) continue;
    const store = stores.get(t[0]);
    if (!store) continue; // eBay, TCGplayer, Amazon, a removed store
    const cur = best.get(store.market);
    if (!cur || t[1] < cur.t[1]) best.set(store.market, { t, store });
  }
  return best;
}

/** Markets where the cheapest in-stock store price fell DROP_MIN_PCT+ (and DROP_MIN_CENTS+) on the previous commit. */
export function dropEvents(o: {
  prev: Record<string, { o: Tuple[] }> | undefined;
  cur: Record<string, { o: Tuple[] }>;
  products: ReadonlyMap<number, SniperProduct>;
  stores: ReadonlyMap<string, SniperStore>;
  fx: Record<string, number>;
}): SniperEvent[] {
  const out: SniperEvent[] = [];
  if (!o.prev) return out;
  for (const [pid, entry] of Object.entries(o.cur)) {
    const product = o.products.get(Number(pid));
    if (!eligible(product)) continue;
    const before = o.prev[pid];
    if (!before) continue;
    const was = cheapestByMarket(before.o, o.stores);
    for (const [market, now] of cheapestByMarket(entry.o, o.stores)) {
      const old = was.get(market);
      if (!old) continue; // nothing in stock before: a restock, not a drop
      const cents = now.t[1];
      const pct = Math.round((1 - cents / old.t[1]) * 100);
      if (pct < DROP_MIN_PCT || old.t[1] - cents < DROP_MIN_CENTS) continue;
      if (!inBand(cents, market, product, DROP_BAND, o.fx)) continue;
      out.push({ kind: "drop", product, store: now.store, cents, ref: plainRef(String(now.t[3])), was: old.t[1], pct });
    }
  }
  return out;
}

/**
 * New pre-orders (2026-11-22: a Canadian store's ETB pre-order sold 10 in 41 minutes through a restock chat): in each market,
 * a product that no tracked store listed on the previous commit (in stock, pre-order or sold out) and that a store now takes
 * pre-orders for. The cheapest such offer; the same price band as a restock.
 */
export function preorderEvents(o: {
  prev: Record<string, { o: Tuple[] }> | undefined;
  cur: Record<string, { o: Tuple[] }>;
  products: ReadonlyMap<number, SniperProduct>;
  stores: ReadonlyMap<string, SniperStore>;
  fx: Record<string, number>;
}): SniperEvent[] {
  const out: SniperEvent[] = [];
  if (!o.prev) return out;
  // a market with no offer at all in the previous shard was not read then (a stale sister): nothing there is "first"
  const read = new Set<Market>();
  for (const e of Object.values(o.prev)) for (const t of e.o) {
    const st = o.stores.get(t[0]);
    if (st) read.add(st.market);
  }
  for (const [pid, entry] of Object.entries(o.cur)) {
    const product = o.products.get(Number(pid));
    if (!eligible(product)) continue;
    const before = new Set<Market>();
    for (const t of o.prev[pid]?.o ?? []) {
      const st = o.stores.get(t[0]);
      if (st) before.add(st.market);
    }
    const best = new Map<Market, { t: Tuple; store: SniperStore }>();
    for (const t of entry.o) {
      if (t[2] !== 2 || !(t[1] > 0)) continue;
      const store = o.stores.get(t[0]);
      if (!store || before.has(store.market) || !read.has(store.market)) continue;
      const cur = best.get(store.market);
      if (!cur || t[1] < cur.t[1]) best.set(store.market, { t, store });
    }
    for (const [market, b] of best) {
      if (!inBand(b.t[1], market, product, PREORDER_BAND, o.fx)) continue;
      out.push({ kind: "preorder", product, store: b.store, cents: b.t[1], ref: plainRef(String(b.t[3])) });
    }
  }
  return out;
}

// ── case drops (owner, 2026-12-18: "boxes and cases everywhere") ─────────
/** A case is posted when its price per box is at least this much under the cheapest in-stock single box of its set. */
export const CASE_MIN_PCT = 5;
/** At most one case post per game a day (the 8 Dec quality bar). */
export const CASE_GAME_GAP_HOURS = 24;

/**
 * How many boxes a store's case title (or its URL handle, the same title in dashes) says it holds: "Case of 6",
 * "6 Booster Boxes", "(12 Boxes)", "6-Box Case". Exactly one stated count from 2 to 24, or null: never guessed from the
 * product type, the game or a usual case size.
 */
export function boxCount(title: string | null | undefined): number | null {
  if (!title) return null;
  const t = title.toLowerCase().replace(/[-_]+/g, " ");
  const found = new Set<number>();
  for (const re of [/\bcase of (\d{1,2})\b/g, /\b(\d{1,2})\s*x?\s*(?:booster\s+|play\s+booster\s+|collector\s+booster\s+|draft\s+booster\s+)?(?:boxes|displays)\b/g, /\b(\d{1,2})\s*(?:booster\s+)?(?:box|display)\s+case\b/g]) {
    for (const m of t.matchAll(re)) found.add(Number(m[1]));
  }
  if (found.size !== 1) return null;
  const n = [...found][0]!;
  return n >= 2 && n <= 24 ? n : null;
}

/** The single box a case holds: the same set's one Booster Box product whose name is the case's name without " Case". */
export function boxOfCase(c: SniperProduct, setOf: (id: number) => number | undefined, boxesInSet: (setId: number) => readonly SniperProduct[]): SniperProduct | null {
  if (c.sealedType !== "Case" || !/ Case$/.test(c.name)) return null;
  const set = setOf(c.id);
  if (set == null) return null;
  const want = c.name.replace(/ Case$/, "");
  const hits = boxesInSet(set).filter((b) => b.sealedType === "Booster Box" && b.name === want);
  return hits.length === 1 ? hits[0]! : null;
}

/**
 * Case candidates in each market: the cheapest in-stock case offer whose handle states its box count, its price in the
 * case's band of TCGplayer's market, its price per box in the box's band and CASE_MIN_PCT+ under the cheapest in-stock
 * single box of the same market. The live check (scripts/sniper.ts) then needs the store's own title to state the same
 * count and recomputes with the live price (caseHolds).
 */
export function caseEvents(o: {
  cur: Record<string, { o: Tuple[] }>;
  products: ReadonlyMap<number, SniperProduct>;
  stores: ReadonlyMap<string, SniperStore>;
  fx: Record<string, number>;
  boxOf: (c: SniperProduct) => SniperProduct | null;
}): SniperEvent[] {
  const out: SniperEvent[] = [];
  for (const [pid, entry] of Object.entries(o.cur)) {
    const product = o.products.get(Number(pid));
    if (!eligible(product) || product.sealedType !== "Case") continue;
    const box = o.boxOf(product);
    if (!box || !box.marketCents) continue;
    const boxBest = cheapestByMarket(o.cur[String(box.id)]?.o ?? [], o.stores);
    const caseBest = new Map<Market, { t: Tuple; store: SniperStore; boxes: number }>();
    for (const t of entry.o) {
      if (t[2] !== 1 || !(t[1] > 0)) continue;
      const store = o.stores.get(t[0]);
      if (!store) continue;
      const boxes = boxCount(String(t[3]).split("?")[0]);
      if (!boxes) continue;
      const cur = caseBest.get(store.market);
      if (!cur || t[1] < cur.t[1]) caseBest.set(store.market, { t, store, boxes });
    }
    for (const [market, c] of caseBest) {
      const single = boxBest.get(market);
      if (!single) continue;
      if (!inBand(c.t[1], market, product, DROP_BAND, o.fx)) continue;
      const perBox = c.t[1] / c.boxes;
      if (!inBand(perBox, market, box, DROP_BAND, o.fx)) continue; // a misread count lands far outside the box's market
      const pct = Math.floor((1 - perBox / single.t[1]) * 100);
      if (pct < CASE_MIN_PCT) continue;
      out.push({ kind: "case", product, store: c.store, cents: c.t[1], ref: plainRef(String(c.t[3])), boxes: c.boxes, box, boxCents: single.t[1], boxStore: single.store, pct });
    }
  }
  return out;
}

/** After the live check: the store's own title states the same count, and the live price still beats the box by CASE_MIN_PCT. */
export function caseHolds(e: SniperEvent, liveTitle: string | null | undefined, liveCents: number): boolean {
  if (e.kind !== "case") return true;
  if (boxCount(liveTitle) !== e.boxes) return false;
  return liveCents / e.boxes <= e.boxCents * (1 - CASE_MIN_PCT / 100);
}

/** Games that had a case post within CASE_GAME_GAP_HOURS (from the posted keys "case|<line>|…"). */
export function recentCaseGames(state: SniperState, now: number): Set<string> {
  const out = new Set<string>();
  for (const [k, v] of Object.entries(state.posted)) {
    if (!k.startsWith("case|")) continue;
    if (now - Date.parse(v.at) < CASE_GAME_GAP_HOURS * 3_600_000) out.add(k.split("|")[1]!);
  }
  return out;
}

// ── dedupe ─────────────────────────────────────────────────────────────────

export interface SniperState {
  v: 1;
  /** key → when it was last posted (ISO) and at what price */
  posted: Record<string, { at: string; cents: number }>;
  /** the last run's counts, for the ops monitor's "Sealed Sniper" check */
  lastRun?: { at: string; candidates: number; fresh: number; posted: number; skipped: Record<string, number> };
}
export const emptySniperState = (): SniperState => ({ v: 1, posted: {} });
export const sniperKey = (e: SniperEvent): string =>
  e.kind === "restock"
    ? `restock|${e.product.id}|${e.store.key}`
    : e.kind === "case" ? `case|${e.product.line}|${e.product.id}|${e.store.market}` : `${e.kind}|${e.product.id}|${e.store.market}`;

const DAY = 86_400_000;

/** Not posted within its cooldown (a drop: unless the price is a further DROP_REPOST_PCT lower). */
export function isNew(e: SniperEvent, state: SniperState, now: number): boolean {
  const last = state.posted[sniperKey(e)];
  if (!last) return true;
  const age = now - Date.parse(last.at);
  if (e.kind === "restock") return age >= RESTOCK_COOLDOWN_DAYS * DAY;
  if (e.kind === "preorder") return false; // the first pre-order in a market is news once
  if (e.kind === "case") return age >= DROP_COOLDOWN_DAYS * DAY;
  return age >= DROP_COOLDOWN_DAYS * DAY || e.cents <= last.cents * (1 - DROP_REPOST_PCT / 100);
}

/** One post per product a run (its best event), new pre-orders first, then restocks, then drops, the most viewed and valued first; new events only. */
export function rankEvents(events: readonly SniperEvent[], state: SniperState, now: number, demand: (id: number) => number = () => 0): SniperEvent[] {
  const score = (e: SniperEvent) => (e.kind === "preorder" ? 2e9 : e.kind === "restock" ? 1e9 : e.kind === "case" ? 5e8 : 0) + demand(e.product.id) * 1e4 + (e.kind === "drop" ? e.pct * 100 : 0) + (e.product.marketCents ?? 0) / 100;
  const seen = new Set<string>();
  const ranked = events
    .filter((e) => isNew(e, state, now))
    .sort((a, b) => score(b) - score(a) || sniperKey(a).localeCompare(sniperKey(b)))
    .filter((e) => {
      const k = String(e.product.id);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  return spreadGames(ranked);
}

/** At most this many posts of one game lead a run while other games have news; the rest follow (owner, 2026-11-23). */
export const MAX_PER_GAME = 3;

/** The ranked list with each game's first MAX_PER_GAME events in front, in rank order, and every other event after them. */
export function spreadGames(ranked: readonly SniperEvent[]): SniperEvent[] {
  const count = new Map<string, number>();
  const front: SniperEvent[] = [];
  const back: SniperEvent[] = [];
  for (const e of ranked) {
    const g = e.product.line ?? "";
    const n = count.get(g) ?? 0;
    count.set(g, n + 1);
    (n < MAX_PER_GAME ? front : back).push(e);
  }
  return [...front, ...back];
}

/** The state after posting: posted events stamped, entries past both cooldowns forgotten. */
export function recordPosted(state: SniperState, posted: readonly SniperEvent[], now: number): SniperState {
  const keep: SniperState["posted"] = {};
  for (const [k, v] of Object.entries(state.posted)) if (now - Date.parse(v.at) < 30 * DAY) keep[k] = v;
  for (const e of posted) keep[sniperKey(e)] = { at: new Date(now).toISOString(), cents: e.cents };
  return { v: 1, posted: keep, ...(state.lastRun ? { lastRun: state.lastRun } : {}) };
}

// ── the live check ─────────────────────────────────────────────────────────

/** The store path of an offer ref: "handle?variant=1" or a full URL on the store's own host; null for anything else. */
export function productPath(ref: string, base: string): { handle: string; variant: string | null } | null {
  let u: URL;
  try {
    u = /^https?:\/\//.test(ref) ? new URL(ref) : new URL(`${base}/products/${ref}`);
  } catch {
    return null;
  }
  if (u.host.replace(/^www\./, "") !== new URL(base).host.replace(/^www\./, "")) return null;
  const m = u.pathname.match(/\/products\/([^/?#]+)\/?$/);
  if (!m) return null;
  return { handle: decodeURIComponent(m[1]), variant: u.searchParams.get("variant") };
}

/** Shopify's /products/<handle>.js: prices in the shop's cents. */
export interface ShopifyJs {
  title?: string;
  available?: boolean;
  variants?: { id: number; available?: boolean; price?: number }[];
}

/**
 * What the store says now: the variant we list (or, with no variant in the ref, the cheapest available one) must be
 * available, and its price no dearer than ours by more than LIVE_PRICE_TOLERANCE. Returns the live price, or why not.
 */
export function judgeLive(js: ShopifyJs | null, variant: string | null, cents: number): { ok: true; cents: number } | { ok: false; why: string } {
  if (!js || !Array.isArray(js.variants) || !js.variants.length) return { ok: false, why: "no product answer" };
  const vs = variant ? js.variants.filter((v) => String(v.id) === variant) : js.variants.filter((v) => v.available);
  if (!vs.length) return { ok: false, why: variant ? "variant gone" : "nothing available" };
  const v = vs.reduce((a, b) => ((b.price ?? Infinity) < (a.price ?? Infinity) ? b : a));
  if (v.available !== true) return { ok: false, why: "sold out now" };
  if (typeof v.price !== "number" || !(v.price > 0)) return { ok: false, why: "no price" };
  if (v.price > cents * (1 + LIVE_PRICE_TOLERANCE)) return { ok: false, why: `dearer now (${v.price} vs ${cents})` };
  return { ok: true, cents: v.price };
}

// ── the message ────────────────────────────────────────────────────────────

export interface DiscordEmbed {
  title: string;
  url: string;
  description: string;
  color: number;
  thumbnail?: { url: string };
  footer: { text: string };
}

export function productUrl(siteUrl: string, slug: string, drop?: string, now = Date.now()): string {
  const utm = now < PRICE_GAP_UNTIL ? UTM.replace("sealed-sniper", "price-gap") : UTM;
  return `${siteUrl}/card/${slug}?${utm}${drop ? `&utm_content=${drop}` : ""}`;
}

// ── the price-gap hook (Cluely growth study, move 1, 2026-11-26) ───────────
/** Through TCGplayer's Black Friday sale (ends 30 Nov 23:00 New York) every drop leads with ONE real price gap, and every
 * product link in the drop is tagged utm_campaign=price-gap so the hook's clicks read apart from the plain feed's. */
export const PRICE_GAP_UNTIL = Date.UTC(2026, 11, 1, 4, 0);
/** A gap worth leading with: 3+ in-stock stores in one market, the dearest 15%+ and 10+ (of the currency) above the cheapest. */
export const GAP_MIN_STORES = 3;
export const GAP_MIN_RATIO = 1.15;
export const GAP_MIN_CENTS = 1000;
export interface PriceGap {
  name: string;
  slug: string;
  market: Market;
  low: number;
  high: number;
  stores: number;
  /** the gap in US cents, to pick the biggest across markets */
  usd: number;
}

/**
 * The spread of one posted product across the in-stock independent stores of its market: the low is the price just
 * checked at the store (never a lower stale one), the high is the dearest in-stock store our page shows today. Nothing
 * converted is shown; null when the spread is not worth a headline. Never names the dear store.
 */
export function priceGap(e: SniperEvent, liveCents: number, tuples: readonly Tuple[], stores: ReadonlyMap<string, SniperStore>, fx: Record<string, number>): PriceGap | null {
  if (e.kind === "preorder") return null;
  const best = new Map<string, number>();
  best.set(e.store.key, liveCents);
  for (const t of tuples) {
    if (t[2] !== 1 || !(t[1] > 0) || t[0] === e.store.key) continue;
    const s = stores.get(t[0]);
    if (!s || s.market !== e.store.market) continue;
    best.set(t[0], Math.min(best.get(t[0]) ?? Infinity, t[1]));
  }
  const prices = [...best.values()];
  const low = liveCents;
  const high = Math.max(...prices);
  if (Math.min(...prices) < low) return null; // another store is cheaper than the one we post: no headline from it
  if (prices.length < GAP_MIN_STORES || high < low * GAP_MIN_RATIO || high - low < GAP_MIN_CENTS) return null;
  const usd = toUsd(high - low, e.store.market, fx);
  if (usd == null) return null;
  return { name: e.product.name, slug: e.product.slug, market: e.store.market, low, high, stores: prices.length, usd };
}

export const biggestGap = (gaps: readonly (PriceGap | null)[]): PriceGap | null =>
  gaps.reduce<PriceGap | null>((a, g) => (g && (!a || g.usd > a.usd) ? g : a), null);

/** The hook line, Discord form: one real number, the product page linked (no preview card). */
export function gapLine(g: PriceGap, siteUrl: string, drop: string | undefined, now: number): string {
  const cur = CURRENCY[g.market];
  return `💸 **${g.name}** ranges **${money(g.low, cur)} to ${money(g.high, cur)}** across ${g.stores} ${MARKET_NAME[g.market]} stores today. Same product. <${productUrl(siteUrl, g.slug, drop, now)}>`;
}

/** Riftbound drops name RiftCompare and link it (Rift Google plan, 2026-11-25, item 4: brand searches back to 170+ a week by
 * 15 Dec). The Legacy pre-order page until 13 Dec, then the sealed hub; campaign "brand" so the plan reads these apart. */
export const RIFT_LEGACY_UNTIL = Date.UTC(2026, 11, 14, 0, 0);
export function riftCompareUrl(now: number, drop?: string): string {
  const path = now < RIFT_LEGACY_UNTIL ? "/legacy-preorders" : "/sealed";
  return `https://riftcompare.com${path}?utm_source=discord&utm_medium=social&utm_campaign=brand${drop ? `&utm_content=${drop}` : ""}`;
}

/** The drop's one-line head. Never "deals": a restock or a first pre-order is a find, not a discount. The stock caveat is
 * said once here, not in every post (2026-12-08). */
export const dropHead = (n: number): string =>
  `**Sealed Sniper:** ${n} ${n === 1 ? "find" : "finds"}, each checked live at the store minutes before posting. Stock moves fast; the store's page has the final word.`;

/** One run is one drop: ONE Discord message holding every checked post (owner's cap: at most 3 drops a day across the
 * hub; this feed runs twice a day). The id tags each link (utm_content) so clicks can be read per drop. */
export const dropId = (ms: number): string => `sniper-${new Date(ms).toISOString().slice(0, 13).replace(/[-T]/g, "")}`;
/** The Chrome extension's launch line (owner's ask via the extension thread, 2026-11-22): under every drop for 7 days,
 * then gone by itself. Tagged per channel so clicks are read apart. */
// Ended 2026-12-08 (owner: quality over quantity): after 16 days on every drop it was an ad riding on the deals.
export const EXTENSION_PROMO_UNTIL = Date.UTC(2026, 11, 8, 0, 0);
export function extensionPromo(source: "discord" | "telegram", now: number): string | null {
  if (now >= EXTENSION_PROMO_UNTIL) return null;
  return `🧩 See what you'd save on TCGplayer and other shops: free Chrome extension https://chromewebstore.google.com/detail/fdhpgledimoadpaokiipficepklogmha?utm_source=${source}&utm_medium=social&utm_campaign=extension`;
}

export function dropMessage(embeds: DiscordEmbed[], now = Date.now(), hook: string | null = null): { username: string; content: string; embeds: DiscordEmbed[]; allowed_mentions: { parse: never[] } } {
  const n = embeds.length;
  const promo = extensionPromo("discord", now);
  return {
    username: "Sealed Sniper",
    content: `${hook ? `${hook}\n` : ""}${dropHead(n)}${promo ? `\n${promo.replace(/(https:\S+)/, "<$1>")}` : ""}`,
    embeds: embeds.slice(0, 10),
    allowed_mentions: { parse: [] },
  };
}

/** Telegram's channel name for the drops (t.me/tcgdealsrestocks, created 2026-11-21). */
export const TELEGRAM_CHANNEL = "@tcgdealsrestocks";

/**
 * The same drop as one plain-text Telegram message: Discord's bold, links and relative timestamps turned into plain text
 * ("HH:MM UTC"), every link tagged utm_source=telegram, kept under Telegram's 4,096 characters (whole deals only).
 */
export function telegramText(embeds: DiscordEmbed[], now = Date.now(), hook: string | null = null): string {
  const plain = (t: string) =>
    t
      .replace(/<t:(\d+):R>/g, (_, s: string) => `at ${new Date(Number(s) * 1000).toISOString().slice(11, 16)} UTC`)
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1: $2")
      .replace(/\*\*/g, "")
      .replace(/\*\(([^)]*)\)\*/g, "($1)")
      .replace(/utm_source=discord/g, "utm_source=telegram");
  const parts: string[] = [];
  const promo = extensionPromo("telegram", now);
  const lead = hook ? `${plain(hook).replace(/<(https:\S+)>/, "$1")}\n` : "";
  const head = (n: number) => `${lead}${dropHead(n).replace(/\*\*/g, "")}${promo ? `\n${promo}` : ""}`;
  for (const e of embeds.slice(0, 10)) {
    const part = `${plain(e.title)}\n${plain(e.description)}`;
    if ([head(parts.length + 1), ...parts, part].join("\n\n").length > 4096) break;
    parts.push(part);
  }
  return parts.length ? [head(parts.length), ...parts].join("\n\n") : "";
}

// ── affiliate links in the drop (owner, 2026-12-01: "our bot should have some affiliate links to ebay and tcgplayer") ──
// Each post links a tagged eBay search of the market's own eBay (no eBay price, ever: this site has no keyset) and
// TCGplayer's own product page through the Impact link, both labelled as affiliate links in the post. The customid /
// subId1 is `tcgprices-discord-<market>-<kind>-<product id>` so the earnings read apart from the site's.
const EBAY_MARKETS = new Set<Market>(["US", "UK", "AU", "CA"]);

export function dropLinks(e: SniperEvent): { ebay: string | null; tcgplayer: string | null } {
  const m = e.store.market;
  const sub = subId("discord", m, e.kind, e.product.id);
  const words = `${lineById(e.product.line)?.ebayQuery ?? ""} ${e.product.name}`.replace(/\s+/g, " ").trim();
  const ebay = EBAY_MARKETS.has(m) ? ebayAffiliateUrl(ebaySearchUrl(words, m as "US" | "UK" | "AU" | "CA"), sub) : null;
  const tcgplayer = e.product.tcgUrl && /^https:\/\/www\.tcgplayer\.com\//.test(e.product.tcgUrl) ? tcgplayerAffiliateUrl(e.product.tcgUrl, sub) : null;
  return { ebay, tcgplayer };
}

/** One Discord embed for a checked event. `checkedAt` is the live check's time (ms), shown as a live relative timestamp. */
export function embedFor(e: SniperEvent, liveCents: number, checkedAt: number, siteUrl: string, drop?: string): DiscordEmbed {
  const cur = CURRENCY[e.store.market];
  const game = GAME_LABEL[e.product.line ?? ""] ?? "";
  const ts = Math.floor(checkedAt / 1000);
  const links = dropLinks(e);
  const lines = [
    `${FLAG[e.store.market]} **${money(liveCents, cur)}** at **${e.store.name}**`,
    e.kind === "case"
      ? `${e.boxes} boxes, so **${money(Math.round(liveCents / e.boxes), cur)} a box**. The cheapest single box in stock was ${money(e.boxCents, cur)} at ${e.boxStore.name} at our previous check (${Math.round((1 - liveCents / e.boxes / e.boxCents) * 100)}% less a box in the case).`
      : e.kind === "preorder"
      ? `The first ${MARKET_NAME[e.store.market]} store we track to take pre-orders for it.`
      : e.kind === "restock" ? "Sold out at our previous check, in stock now." : `Cheapest ${e.store.market} store price was ${money(e.was, cur)} at our previous check (${e.pct}% lower now).`,
    // the market price is always US dollars: say so beside a price in another currency (a C$259.99 box read as dearer than "$174.71")
    e.product.marketCents ? (e.store.market === "US" ? `TCGplayer market: ${money(e.product.marketCents, "USD")}` : `TCGplayer market (US): US${money(e.product.marketCents, "USD")}`) : null,
    `${e.kind === "preorder" ? "Open for pre-order" : "In stock"} at the store when checked <t:${ts}:R>.`,
    [`[Compare every store](${productUrl(siteUrl, e.product.slug, drop, checkedAt)})`, links.ebay ? `[eBay](${links.ebay})` : null, links.tcgplayer ? `[TCGplayer](${links.tcgplayer})` : null]
      .filter(Boolean)
      .join(" · ") + (links.ebay || links.tcgplayer ? " *(eBay and TCGplayer are affiliate links)*" : ""),
    e.product.line === "rb" ? `Every Riftbound price, every day, on [RiftCompare](${riftCompareUrl(checkedAt, drop)})` : null,
  ].filter(Boolean);
  return {
    title: `${e.kind === "preorder" ? `${FLAG[e.store.market]} First pre-order` : e.kind === "restock" ? "Back in stock" : e.kind === "case" ? "Case beats the box" : "Price drop"}: ${e.product.name}`.slice(0, 250),
    url: productUrl(siteUrl, e.product.slug, drop, checkedAt),
    description: lines.join("\n"),
    color: e.kind === "preorder" ? 0xf59e0b : e.kind === "restock" ? 0x22c55e : e.kind === "case" ? 0x8b5cf6 : 0x3b82f6,
    ...(e.product.image ? { thumbnail: { url: e.product.image } } : {}),
    footer: { text: `Sealed Sniper · ${game}${e.product.sealedType ? ` · ${e.product.sealedType}` : ""} · tcgprices.app` },
  };
}
