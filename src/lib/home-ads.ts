// The home page's two ad surfaces (components/home/HomeAds.tsx; owner, 2026-12-28): what each shows. Pure, safe in the browser.
import type { HomeAdPool, HomeAdTile } from "./card-ads";
import { AD_CASE_MAX, adKind } from "./ad-lineup";
import type { Market } from "./site-types";

/** Products in each browse card. */
export const BROWSE_MAX = 6;
/** Fewer than this and a browse card is not drawn. */
export const BROWSE_MIN = 3;
/** eBay's price is shown for this long after the import read it, as on the product page. */
export const EBAY_FRESH_MS = 26 * 3600_000;

/** The eBay a market shops on. */
export const ebayHome = (m: Market): "US" | "UK" | "AU" | "CA" => (m === "UK" || m === "AU" || m === "CA" ? m : "US");

/** `live`: a held listing with its price; otherwise the link is a search and no price is claimed. */
export interface HomeAdPick extends HomeAdTile {
  live: boolean;
}
export interface HomeAdPicks {
  hero: { tcg: HomeAdPick | null; ebay: HomeAdPick | null };
  browse: { tcg: HomeAdPick[]; ebay: HomeAdPick[] };
}

/** The hero shows the line-up's first case at each shop, a different one (owner, 2026-12-31: "Cases first as well. Big ticket items"; it was a
 *  US$40 to US$500 box). The boxes are in the two rows right under it. */
const heroFit = (t: HomeAdTile) => adKind(t.name)?.tier === "case" && t.cents <= AD_CASE_MAX;

/** No product twice in the hero, and neither hero product again in its own shop's browse card. */
export function pickHomeAds(pool: HomeAdPool, market: Market, now: number): HomeAdPicks {
  const tcg = pool.tcg.map((t): HomeAdPick => ({ ...t, live: true }));
  const held = (pool.ebay[market] ?? []).filter((t) => t.at && now - Date.parse(t.at) < EBAY_FRESH_MS).map((t): HomeAdPick => ({ ...t, live: true }));
  // Too few fresh listings on the visitor's own eBay: the same products as plain searches, never a price of ours.
  const ebay = held.length > BROWSE_MIN ? held : pool.tcg.map((t): HomeAdPick => ({ ...t, live: false }));
  // eBay picks first (owner, 2026-12-30: "get more eBay ads more attention").
  const heroEbay = ebay.find(heroFit) ?? ebay[0] ?? null;
  const others = tcg.filter((t) => t.id !== heroEbay?.id);
  const heroTcg = others.find(heroFit) ?? others[0] ?? null;
  return {
    hero: { tcg: heroTcg, ebay: heroEbay },
    browse: { tcg: tcg.filter((t) => t.id !== heroTcg?.id).slice(0, BROWSE_MAX), ebay: ebay.filter((t) => t.id !== heroEbay?.id).slice(0, BROWSE_MAX) },
  };
}
