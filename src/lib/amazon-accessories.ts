// Card-care picks on Amazon in the quick view (owner, 2026-12-16: "we need some more amazon links on riftcompare quickviews and
// our other sites"). Ported from RiftCompare, DexCompare and MTG Compare (TCGEmpire 997, CompareEmpire 582, mtgcompare 467). Why
// it pays: an Associates click pays on everything bought on Amazon in the next 24 hours, and 274 of the 290 items our US
// visitors ordered in the 30 days to 9 Dec were not the product we linked. Someone opening a sealed product needs sleeves,
// toploaders and a binder, so the picks are useful and closely tied to the page (Associates Participation Requirements (o):
// the visitor opened this quick view for that product, the case the owner accepted for the Amazon row on 2026-11-06).
//
// Rules (memory "amazon-associates-rules"): each link is an exact product-name search on the market's own Amazon (never a
// category or a bare keyword) through /go, which adds the market's hard-coded tag and the sub-tag
// tcgprices-<market>-amazon-accessory-qv-<product>; rel sponsored; an "Ad" label and the Associates statement; NO price, rating
// or stock (this site has no Amazon API keys, and these are not priced). Only where Amazon converts for us (US, UK, Canada).
// Never in an uninvited pop-up, a strip or the phone dock. Pure: tests/amazon-accessories.test.ts.
import { AMAZON_STORES, amazonSearchUrl } from "./affiliate";
import type { Market } from "./site-types";

export interface AccessoryPick {
  /** Stable key. */
  key: string;
  /** What the visitor reads. */
  label: string;
  /** The exact product name searched on Amazon. */
  query: string;
}

export const ACCESSORY_PICKS: readonly AccessoryPick[] = [
  { key: "toploaders", label: "Toploaders", query: "Ultra PRO Toploaders 3x4 Regular 25 Count" },
  { key: "penny-sleeves", label: "Penny sleeves", query: "Ultra PRO Penny Sleeves 100 Count" },
  { key: "magnetic-holders", label: "Magnetic holders", query: "Ultra PRO ONE-TOUCH Magnetic Card Holder 35pt" },
  { key: "matte-sleeves", label: "Matte deck sleeves", query: "Dragon Shield Matte Sleeves Standard Size 100" },
  { key: "zip-binder", label: "9-pocket zip binder", query: "Vault X 9 Pocket Exo-Tec Zip Binder" },
  { key: "deck-box", label: "Deck box", query: "Ultimate Guard Boulder Deck Case 100+ Standard Size" },
];

/** The click's `from` (the buy_click placement and the ascsubtag's page part). */
export const ACCESSORY_PLACEMENT = "amazon-accessory-qv";
export const ACCESSORY_MARKETS: ReadonlySet<Market> = new Set<Market>(["US", "UK", "CA"]);
export const ACCESSORY_XMAS_UNTIL = Date.UTC(2026, 11, 26, 13);

export const accessoryEligible = (market: Market | null | undefined): boolean => !!market && ACCESSORY_MARKETS.has(market) && !!AMAZON_STORES[market];
// SWITCHED OFF (owner, 2026-12-21: "get rid of" what performs badly, it "repels people"): the card-care picks drew ~0
// recorded clicks in the 6-20 Dec read (/ops/non-row-ads-2026-12-20). Set true to restore; nothing else was removed.
export const AMAZON_PICKS_ON: boolean = false;
export const showsAccessories = (market: Market | null | undefined): boolean => AMAZON_PICKS_ON && accessoryEligible(market);
export const accessoryXmas = (now: number = Date.now()): boolean => now < ACCESSORY_XMAS_UNTIL;

/** The untagged exact-name search on the market's Amazon (/go tags it), or null where the picks are not shown. */
export function accessorySearch(market: Market, pick: AccessoryPick): string | null {
  if (!showsAccessories(market)) return null;
  const url = amazonSearchUrl(pick.query, market);
  if (!url) return null;
  const u = new URL(url);
  u.searchParams.delete("tag");
  return u.toString();
}
