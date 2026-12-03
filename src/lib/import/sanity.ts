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

/** The launch reference as stored in meta.json: the reference (USD cents) and when 3+ stores last set it. */
export interface LaunchRef {
  cents: number;
  at: string;
}

/** launchReferenceCents, except that with one or two stores left a reference 3+ stores set within LAUNCH_REF_HOLD_H
 *  (`held`, already filtered by age) still stands. It never rises above TCGplayer's market, and with no store at all
 *  there is nothing to judge, so the market stands. */
export function heldLaunchReference(ref: number | null | undefined, storeUsd: number[], held: number | null | undefined): number | null {
  if (ref == null) return null;
  if (storeUsd.length >= LAUNCH_MIN_STORES || held == null || !(held > 0) || storeUsd.length === 0) return launchReferenceCents(ref, storeUsd);
  return Math.min(ref, held);
}

/** Tomorrow's held references: today's 3+-store reference where it is under the market (`at` = now), else yesterday's,
 *  kept until LAUNCH_REF_HOLD_H after it was set; only for products `keep` says are still upcoming. */
export function nextLaunchRefs(prev: ReadonlyMap<number, LaunchRef>, fresh: ReadonlyMap<number, number>, now: Date, keep: (id: number) => boolean): Map<number, LaunchRef> {
  const out = new Map<number, LaunchRef>();
  for (const [id, r] of prev) if (keep(id) && now.getTime() - Date.parse(r.at) <= LAUNCH_REF_HOLD_H * 3_600_000) out.set(id, r);
  for (const [id, cents] of fresh) if (keep(id)) out.set(id, { cents: Math.round(cents), at: now.toISOString() });
  return out;
}
