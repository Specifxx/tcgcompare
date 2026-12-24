// Price sanity for the rows the import builds itself (TCGplayer and eBay).
// Store rows are checked as they match (scripts/import-all.ts, step 1); these
// two were trusted as they came, and showed a US$1.00 TCGplayer "low" on a
// US$150 booster box and a booster-box listing as a booster pack on eBay.

/** TCGplayer's "low" is its single cheapest listing, junk included. Under half
 *  the market price it is a mislisting or a damaged copy, not a price anyone
 *  can count on: show the market price instead. Below US$3 (the store rule's
 *  floor) a cent-level low is normal and stays. */
export function tcgplayerOfferCents(lows: number[], ref: number | null | undefined): number | null {
  const low = lows.length ? Math.min(...lows) : null;
  if (low == null) return ref ?? null;
  if (ref != null && ref >= 300 && low < ref * 0.5) return ref;
  return low;
}

/** The USD price an eBay row is judged against: TCGplayer's reference, or for a
 *  product TCGplayer doesn't price yet (a launch-week pack) the cheapest
 *  in-stock store price. Null means nothing to judge by. */
export function ebayReferenceUsd(ref: number | null | undefined, storeUsd: number[]): number | null {
  if (ref != null) return ref;
  return storeUsd.length ? Math.min(...storeUsd) : null;
}

/** An eBay row is shown only against a reference, and only within a quarter to
 *  four times it (the store rule): outside that it is another product. */
export function ebayTrusted(usd: number, reference: number | null): boolean {
  return reference != null && usd >= reference * 0.25 && usd <= reference * 4;
}

/** The right product at the wrong price (2026-12-22, every eBay row read by eye). The eBay row opens the price table, so where
 *  five or more shops have the product in stock it is held to what they ask, in their own market and currency:
 *   - under three quarters of the cheapest of them AND of TCGplayer's market, postage included, is too good to be true (a
 *     Phantasmal Flames booster box at US$220 beside 19 shops from US$345: the price of a fake, not of a bargain);
 *   - over 1.75 times their median AND over 1.5 times TCGplayer's market is not eBay's price for it, only the cheapest listing
 *     one search happened to read (a One Piece booster box at US$649.99 beside 18 shops from US$204.99). The shops' prices are
 *     without postage and eBay's often include it, so a parcel's worth (US$8) comes on top: a US$10 pack is right beside US$5.
 *  With fewer shops there is nothing to hold it to but ebayTrusted, and a dear row is kept: it may be the only listing there
 *  is. No row left means the tagged search with our labelled estimate (lib/estimate.ts). */
export interface EbayBand {
  min: number;
  max: number;
}
export const EBAY_BAND = { shops: 5, floor: 0.75, median: 1.75, market: 1.5, postageUsd: 800 };

/** The band for one product in one market, in that market's cents. `shops`: the cheapest in-stock price of each shop;
 *  `marketCents`: TCGplayer's market in the same currency; `rate`: that currency per US dollar. */
export function ebayBand(shops: readonly number[], marketCents: number | null | undefined, rate = 1): EbayBand {
  const s = shops.filter((c) => c > 0).sort((a, b) => a - b);
  if (s.length < EBAY_BAND.shops) return { min: 0, max: Infinity };
  const median = s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return {
    min: Math.min(s[0], marketCents || Infinity) * EBAY_BAND.floor,
    max: Math.max(median * EBAY_BAND.median, (marketCents || 0) * EBAY_BAND.market) + EBAY_BAND.postageUsd * rate,
  };
}

/** The band from a product's own offers: its in-stock store rows in the market, one price a shop. `usdMarket`: TCGplayer's
 *  market in US cents. */
export function ebayBandOf(offers: readonly { source: string; market: string; cents: number; inStock: boolean }[] | undefined, market: string, usdMarket: number | null | undefined, rate: number): EbayBand {
  const cheapest = new Map<string, number>();
  for (const o of offers ?? []) {
    if (!o.inStock || o.market !== market || /^(ebay|tcgplayer|amazon)/.test(o.source)) continue;
    cheapest.set(o.source, Math.min(o.cents, cheapest.get(o.source) ?? Infinity));
  }
  return ebayBand([...cheapest.values()], usdMarket == null ? null : usdMarket * rate, rate);
}

/** A cheap product (TCGplayer market under US$3) has no low or high band worth judging by ratio, but a store price far above
 *  it is still a different product: a pack priced at the box (US$109.99 against a US$2.19 pack, 2026-11-16 audit). Over
 *  five times the market and over this many cents is not a pack's price. */
export const CHEAP_HIGH_CENTS = 1500;

/** Is a store price (USD cents) a believable price for the product with this TCGplayer market (USD cents)? From US$3 up the band is
 *  the store rule (under OFFER_FLOOR of market or over four times it is another product); under US$3 only the high side applies. */
export function storePriceTrusted(usd: number, ref: number | null | undefined, floorShare: number): boolean {
  if (ref == null) return true;
  if (ref >= 300) return usd >= ref * floorShare && usd <= ref * 4;
  return usd <= Math.max(ref * 5, CHEAP_HIGH_CENTS);
}

/** Before release TCGplayer's "market" is a handful of early pre-order sales, often far above what stores ask: Riftbound's
 *  Legacy Vault Bundle read US$94.65 on 2026-11-20 while ten shops in six markets asked US$31-50, so the 50% floor
 *  left 9 of its 10 store rows out. For a product of an upcoming set, the band is judged against the lower of TCGplayer's
 *  market and the median of the cheapest in-stock price of at least LAUNCH_MIN_STORES distinct stores (USD). Fewer stores
 *  than that, or a released set, and TCGplayer's market stands alone. One store, or two, cannot move it. */
export const LAUNCH_MIN_STORES = 3;

export function launchReferenceCents(ref: number | null | undefined, storeUsd: number[]): number | null {
  if (ref == null) return null;
  if (storeUsd.length < LAUNCH_MIN_STORES) return ref;
  const s = [...storeUsd].sort((a, b) => a - b);
  const mid = s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return Math.min(ref, mid);
}

/** A launch reference that 3+ stores set is held this long after the last import that saw 3+ stores (2026-12-03: the
 *  Weiss Schwarz Persona 30th box had three US pre-orders at US$44-63 against a US$199.69 pre-order market on 2 Dec; on
 *  3 Dec one of the three left, the reference fell back to the market and the other two, the same listings at the same
 *  prices, were refused with it). One store leaving is not evidence that the other stores' prices became wrong. */
export const LAUNCH_REF_HOLD_H = 7 * 24;

/** The launch reference as stored in meta.json: the reference (USD cents), when 3+ stores last set it, and which. */
export interface LaunchRef {
  cents: number;
  at: string;
  stores: string[];
}

/** The held reference (USD cents) for today's stores, or null: only while it is within LAUNCH_REF_HOLD_H and at least
 *  one of the stores that set it still lists the product, so a newcomer alone is never judged against it. */
export function heldCentsFor(r: LaunchRef | undefined, today: Iterable<string>, now: Date): number | null {
  if (!r || !(r.cents > 0) || !(now.getTime() - Date.parse(r.at) <= LAUNCH_REF_HOLD_H * 3_600_000)) return null;
  const set = new Set(r.stores ?? []);
  for (const k of today) if (set.has(k)) return r.cents;
  return null;
}

/** launchReferenceCents, except that with one or two stores left a reference 3+ stores set (`held`, from heldCentsFor)
 *  still stands. It never rises above TCGplayer's market, and with no store at all the market stands. */
export function heldLaunchReference(ref: number | null | undefined, storeUsd: number[], held: number | null | undefined): number | null {
  if (ref == null) return null;
  if (storeUsd.length >= LAUNCH_MIN_STORES || held == null || !(held > 0) || storeUsd.length === 0) return launchReferenceCents(ref, storeUsd);
  return Math.min(ref, held);
}

/** Tomorrow's held references. `judged`: every product 3+ stores priced today, with the reference they set when it is
 *  under the market (`at` = now) or null when it is not (the market was right: any older hold is dropped). Everything
 *  else keeps yesterday's entry until LAUNCH_REF_HOLD_H after it was set, while `keep` says it is still upcoming. */
export function nextLaunchRefs(prev: ReadonlyMap<number, LaunchRef>, judged: ReadonlyMap<number, { cents: number; stores: string[] } | null>, now: Date, keep: (id: number) => boolean): Map<number, LaunchRef> {
  const out = new Map<number, LaunchRef>();
  for (const [id, r] of prev) if (keep(id) && !judged.has(id) && now.getTime() - Date.parse(r.at) <= LAUNCH_REF_HOLD_H * 3_600_000) out.set(id, r);
  for (const [id, f] of judged) if (f && keep(id)) out.set(id, { cents: Math.round(f.cents), at: now.toISOString(), stores: [...f.stores].sort() });
  return out;
}

/** High-value, tightly priced sealed kinds: a store far under its peers here is another product. */
const TIGHT = /\b(booster box|display|case)\b/i;

/**
 * Store rows priced far under every other store selling the same product in the same market: a Japanese box, a
 * pack, a shop's own "loyalty box" or another set filed under the product's id more often than a real deal (One Piece
 * OP-18's box at US$94.99 and OP-16's at US$100 against US$165+ at every other US store, 2026-12-17). Under 65% of the
 * median of the other in-stock stores for a box, display or case (by the product's name), 50% for anything else,
 * with three others to judge by, and (when TCGplayer has a market) under 75% of it too. Returns the offers to drop. Only refuses. Pure.
 */
export function underPeers<T extends { source: string; market: string; cents: number; inStock: boolean; printing?: string }>(
  list: readonly T[],
  productName: string | undefined,
  /** TCGplayer's market (US cents) and a row's price in US cents: when known, a row is dropped only under 75% of it too. */
  ref?: { marketUsdCents: number | null | undefined; usd: (o: T) => number },
): Set<T> {
  const ratio = TIGHT.test(productName ?? "") ? 0.65 : 0.5;
  const groups = new Map<string, T[]>();
  for (const o of list) {
    if (!o.inStock) continue;
    const k = `${o.market}|${o.printing ?? ""}`;
    groups.set(k, [...(groups.get(k) ?? []), o]);
  }
  const drop = new Set<T>();
  for (const rows of groups.values()) {
    if (rows.length < 4) continue;
    for (const o of rows) {
      const p = rows.filter((r) => r !== o).map((r) => r.cents).sort((a, b) => a - b);
      const mid = p.length % 2 ? p[(p.length - 1) / 2] : (p[p.length / 2 - 1] + p[p.length / 2]) / 2;
      // Old stock at its shelf price is real: a row at or near TCGplayer's market stays, whatever the other shops ask.
      const nearMarket = ref?.marketUsdCents != null && ref.marketUsdCents > 0 && ref.usd(o) >= ref.marketUsdCents * MARKET_SHARE;
      if (o.cents < mid * ratio && !nearMarket) drop.add(o);
    }
  }
  return drop;
}

/** A store row at 75% of TCGplayer's market or more is never dropped by underPeers. */
export const MARKET_SHARE = 0.75;

/** With no TCGplayer market to hold a store price to, the other shops are the reference: this many of them, and the same four times. */
export const OVER_PEERS = { others: 3, times: 4 };

/**
 * storePriceTrusted refuses a store price over four times TCGplayer's market. A product TCGplayer has no market for (a new
 * launch, a reprint) had no upper limit at all, so a box's price or a placeholder stood on a pack's page: US$180 as the only US
 * price of the 30th Celebration 2-Pack Blister, which 32 shops elsewhere sell at about US$27, and CA$999.99 on a Lorcana pack
 * (2026-12-24). A row over four times the median of the other shops that have it in stock, one price a shop, in US dollars and
 * over every market, is another product; a sold-out row is judged too, as storePriceTrusted does, but never counts as one of
 * the others. Shops in other countries count: a launch often has one shop in a country. `shopOf` names the shop behind a
 * source, since one shop selling in two countries has two. Returns the offers to drop. Only refuses. Pure.
 */
export function overPeers<T extends { source: string; inStock: boolean }>(
  list: readonly T[],
  marketUsdCents: number | null | undefined,
  usd: (o: T) => number,
  shopOf: (source: string) => string = (s) => s,
): Set<T> {
  const drop = new Set<T>();
  if (marketUsdCents != null && marketUsdCents > 0) return drop;
  const cheapest = new Map<string, number>();
  for (const o of list) if (o.inStock) cheapest.set(shopOf(o.source), Math.min(usd(o), cheapest.get(shopOf(o.source)) ?? Infinity));
  for (const o of list) {
    const p = [...cheapest].filter(([k]) => k !== shopOf(o.source)).map(([, c]) => c).sort((a, b) => a - b);
    if (p.length < OVER_PEERS.others) continue;
    const mid = p.length % 2 ? p[(p.length - 1) / 2] : (p[p.length / 2 - 1] + p[p.length / 2]) / 2;
    if (usd(o) > mid * OVER_PEERS.times) drop.add(o);
  }
  return drop;
}
