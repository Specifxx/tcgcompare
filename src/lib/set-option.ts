import { CURRENCY, type Market, type Offer, type Product } from "./site-types";

type Item = Pick<Product, "id" | "slug" | "name" | "kind" | "sealedType" | "setId">;
type Quote = Pick<Offer, "market" | "currency" | "source" | "inStock" | "stale" | "cents" | "preorder">;
export type Option = { slug: string; name: string; market: Market; cents: number; preorder: boolean };
const open = (o: Quote) => o.inStock && !o.stale && o.cents > 0 && o.currency === CURRENCY[o.market];

// Never suggest a different single for a deck. For sealed products use the
// already-loaded set recommendations and one local quote per unavailable market.
export function setOptions(current: Item, offers: Quote[], related: Item[], best: (id: number) => Quote[], upcoming: boolean): Option[] {
  if (current.kind !== "sealed") return [];
  const stocked = new Set(offers.filter(open).map(o => o.market));
  const picks = new Map<Market, Option>();
  const preferred = (p: Item) => Number(!!current.sealedType && p.sealedType === current.sealedType);
  for (const item of [...related].sort((a, b) => preferred(b) - preferred(a))) {
    if (item.id === current.id || item.slug === current.slug || item.name === current.name ||
        item.kind !== current.kind || item.setId !== current.setId || item.sealedType === "Insert") continue;
    for (const o of best(item.id)) {
      if (stocked.has(o.market) || !open(o) || o.source === "ebay" || o.source === "amazon") continue;
      // The first related item in this market wins, preferring the original
      // format. Compare prices only within the same product.
      const pick = picks.get(o.market);
      if (pick && (pick.slug !== item.slug || pick.cents <= o.cents)) continue;
      picks.set(o.market, { slug: item.slug, name: item.name, market: o.market, cents: o.cents, preorder: upcoming || !!o.preorder });
    }
  }
  return [...picks.values()];
}
