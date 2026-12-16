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
  // The six related tiles skew towards expensive products. Use the same
  // already-loaded set summaries, without loading any additional offer files.
  const bulk = (p: Item) => /\b(case|display)\b/i.test(p.sealedType ?? "") || /\bcase\b/i.test(p.name);
  const pack = (p: Item) => /\bpack\b/i.test(p.sealedType ?? "");
  const ranks = new Map<Market, number>();
  for (const item of related) {
    if (item.id === current.id || item.slug === current.slug || item.name === current.name ||
        item.kind !== current.kind || item.setId !== current.setId || item.sealedType === "Insert") continue;
    if ((!bulk(current) && bulk(item)) || (pack(current) && !pack(item))) continue;
    const same = current.sealedType && current.sealedType !== "Other" && item.sealedType === current.sealedType;
    for (const o of best(item.id)) {
      if (stocked.has(o.market) || !open(o) || o.source === "ebay" || o.source === "amazon") continue;
      const preorder = upcoming || !!o.preorder;
      const rank = (preorder ? 2 : 0) + (same ? 0 : 1);
      const prev = ranks.get(o.market) ?? Infinity;
      if (rank > prev || (rank === prev && picks.get(o.market)!.cents <= o.cents)) continue;
      ranks.set(o.market, rank);
      picks.set(o.market, { slug: item.slug, name: item.name, market: o.market, cents: o.cents, preorder });
    }
  }
  return [...picks.values()];
}
