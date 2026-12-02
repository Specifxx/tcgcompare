// The order of a product's price rows for one market, shared by the price
// table, the phone buy block and the sticky buy bar so they can never disagree
// about which row is "cheapest" (RiftCompare's computeMarket, same rule).
//
//   1. the market's own in-stock offers, cheapest DELIVERED TOTAL first
//   2. outside the US, TCGplayer and eBay US as the reference ("≈" converted)
//   3. the market's out-of-stock offers, cheapest total first (the table folds them)
//
// Delivered total, not item price (mobile fixes, 2026-12-02; DexCompare
// BUG-05): a row whose postage is known ranks by item + postage; a row whose
// postage is unknown ranks after every known-total row, in item-price order,
// because its total could be anything. The table shows the total as the main
// price and the item price under it, so the order on screen is the order of
// the numbers the visitor actually pays.
//
// eBay and TCGplayer CAN be the cheapest (owner rule of 2026-11-14 reversed
// 2026-12-02, Bill: if eBay or TCGplayer have the best price they get the big
// BEST PRICE badge and the header names them). TCGplayer is eligible here;
// eBay stays excluded because this site carries no eBay prices at all (lib/
// no-ebay-prices.ts: eBay offers are dropped when a stored entry is read, so
// an eBay row can never be a real price). Amazon stays excluded: its table
// row is a pinned estimate, not a live offer.
import type { Market, Offer } from "./site-types";

export interface PriceRows {
  inStock: Offer[];
  refs: Offer[];
  outOfStock: Offer[];
  /** Stale TCGplayer rows (past the age bound): the last price with its last-checked time, never the best price (owner, 2026-12-02). This site carries no eBay prices, so no stale eBay row can exist here. */
  stale: Offer[];
  /** The market's cheapest in-stock offer by delivered total, or null. Never a reference row, never Amazon, never eBay (this site carries no eBay prices). */
  cheapest: Offer | null;
  /**
   * When `cheapest` is a store (whose link pays nothing), the market's cheapest
   * in-stock eBay or TCGplayer offer if it is within PAID_ALTERNATIVE_BAND of
   * it, with how much more it costs; else null. The phone buy block names it on
   * a second line (2026-10-27, owner: more eBay and TCGplayer clicks), or an eBay
   * search when there is none (2026-10-28). A real
   * row at its real price, never called cheaper, never reordered.
   */
  paidAlternative: { offer: Offer; pctMore: number } | null;
  /**
   * The table's display order (owner, 2026-10-27: "the top rows should be eBay
   * and TCGplayer, even if they are not the cheapest"): the market's cheapest
   * eBay offer and its cheapest TCGplayer offer (a local row, else the US
   * reference), eBay on top (`pinnedOrder`), then every other live row (in stock, then references), then the stale
   * TCGplayer rows with their last price, then out of stock. `pinned` holds the two moved rows. `cheapest` is unchanged.
   */
  display: Offer[];
  pinned: Offer[];
}

/** At most 50% above the cheapest in-stock delivered total (20% until 2026-10-28, when the owner asked for eBay to be pushed harder). */
export const PAID_ALTERNATIVE_BAND = 1.5;

const isPaidSource = (o: Offer) => o.source === "ebay" || o.source === "tcgplayer";

/** Delivered total in cents, or null when the postage is unknown. */
export const deliveredTotalOf = (o: Pick<Offer, "cents" | "shippingCents">): number | null =>
  o.shippingCents == null ? null : o.cents + o.shippingCents;

/** Known totals first by total, then unknown-postage rows by item price. */
const byTotal = (a: Offer, b: Offer) => {
  const ta = deliveredTotalOf(a);
  const tb = deliveredTotalOf(b);
  if (ta != null && tb != null) return ta - tb;
  if (ta != null) return -1;
  if (tb != null) return 1;
  return a.cents - b.cents;
};

const byPrice = (a: Offer, b: Offer) => a.cents - b.cents;

export function priceRows(offers: Offer[], market: Market): PriceRows {
  const local = offers.filter((o) => o.market === market);
  const inStock = local.filter((o) => o.inStock).sort(byTotal);
  // Stale marketplace rows are neither live nor out of stock: they keep showing with their last price and last-checked time.
  // TCGplayer only: this site carries no eBay prices (lib/no-ebay-prices.ts).
  const stale = local.filter((o) => o.stale && o.source === "tcgplayer").sort(byTotal);
  const outOfStock = local.filter((o) => !o.inStock && !o.stale).sort(byTotal);
  const refs = market === "US" ? [] : offers.filter((o) => o.market === "US" && (o.source === "tcgplayer" || o.source === "ebay")).sort(byPrice);
  const cheapest = inStock.find((o) => o.source !== "amazon" && o.source !== "ebay") ?? null;
  let paidAlternative: PriceRows["paidAlternative"] = null;
  if (cheapest && !isPaidSource(cheapest)) {
    const alt = inStock.find(isPaidSource);
    const ct = deliveredTotalOf(cheapest) ?? cheapest.cents;
    const at = alt ? (deliveredTotalOf(alt) ?? alt.cents) : null;
    if (alt && at != null && at >= ct && at <= ct * PAID_ALTERNATIVE_BAND) {
      paidAlternative = { offer: alt, pctMore: ct > 0 ? Math.round(((at - ct) / ct) * 100) : 0 };
    }
  }
  const live = [...inStock, ...refs];
  const pick = (src: string) => inStock.find((o) => o.source === src) ?? refs.find((o) => o.source === src);
  const pinned = pinnedOrder(pick("ebay") ?? null, pick("tcgplayer") ?? null, market);
  // The pinned rows lead, then the other live rows, then the stale TCGplayer rows with their last price, then out of
  // stock. A stale US TCGplayer row in a non-US market rides in refs (its usual reference spot), labelled stale; the
  // !live filter keeps it showing exactly once.
  const display = [...pinned, ...live.filter((o) => !pinned.includes(o)), ...stale.filter((o) => !live.includes(o)), ...outOfStock];
  return { inStock, refs, outOfStock, stale, cheapest, paidAlternative, display, pinned };
}

/**
 * The two pinned rows in display order: eBay always first, then TCGplayer
 * (owner, 2026-11-06: eBay and Amazon "sit on the very top", eBay first and
 * Amazon second; the price table draws Amazon right under eBay). From
 * 2026-10-27 to 2026-11-06 the cheaper of the two led, TCGplayer on a tie.
 */
export function pinnedOrder(ebay: Offer | null, tcgplayer: Offer | null, _market?: Market): Offer[] {
  return [ebay, tcgplayer].filter((o): o is Offer => o != null);
}
