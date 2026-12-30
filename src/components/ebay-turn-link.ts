// eBay's turn as a tagged link (lib/ebay-turn.ts): the held listing and its price, or a search on the visitor's own eBay with no price.
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import type { AdTile } from "@/lib/card-ads";
import { ebayHomeOf, ebayTurn } from "@/lib/ebay-turn";
import { money } from "@/lib/format";
import type { Market } from "@/lib/site-types";

export function ebayTurnLink(t: AdTile, market: Market, now: number, from: string): { href: string; price: string | null } {
  const home = ebayHomeOf(market);
  const held = ebayTurn(t.eb, market, now);
  // US dollars are named as such for a visitor outside the US.
  const price = held ? `${held.currency === "USD" && market !== "US" ? "US" : ""}${money(held.cents, held.currency)}` : null;
  return { href: goHref({ url: held?.url ?? ebaySearchUrl(t.name, home), source: "ebay", market: home }, t.id, from), price };
}
