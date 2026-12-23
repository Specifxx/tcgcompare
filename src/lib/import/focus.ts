// The sealed focus (SITE.catalogFocus): which sealed products keep a page. Owner, 2026-11-14: "only the more popular
// ones that people are actually buying and there's demand for", never a dead old set's packs.
//
// No click log exists for a new site, so demand is read from what the market itself shows today:
//
// - TCGplayer has a MARKET price for it (it has sold there) of at least `minCents`, and
// - it is recent: its set is not out yet or came out within `headlineMaxAgeMonths` (a headline type: booster box,
//   case, trainer box, bundle, tin, collection, deck) or `otherMaxAgeMonths` (loose packs and everything else), OR
// - stores still stock it: `minStores` of our sister sites' stores in one market have it in stock today, whatever its
//   age (an old box shops keep on the shelf is one people still buy).
//
// A set that is not out yet has no sales, so its headline products stay when a store lists them or TCGplayer shows a
// market price. Inserts and accessories never; a single card TCGplayer filed among the sealed (`singleCardIds`) never;
// any page Search Console shows people finding always (the demand branch).
//
// Hysteresis: a product the last import kept stays while it still has a market price and is inside its age window
// plus `GRACE_MONTHS`, so a page does not flap between a 301 and a 200 on the day it crosses a line.
import type { FocusConfig, Offer, Product, SetInfo, TcgPrice } from "@/lib/site-types";
import { boxStem, packStem } from "@/lib/packs";

export type FocusRule = FocusConfig;

const NOT_STORES = new Set(["tcgplayer", "ebay", "amazon"]);
const DAY = 86_400_000;
const MONTH = 30.44 * DAY;
export const GRACE_MONTHS = 2;

/** The most distinct stores in any one market, counting only in-stock offers or every listing. */
export function storesInOneMarket(offers: readonly Offer[], inStockOnly: boolean): number {
  const per = new Map<string, Set<string>>();
  for (const o of offers) {
    if (NOT_STORES.has(o.source) || (inStockOnly && !o.inStock)) continue;
    if (!per.has(o.market)) per.set(o.market, new Set());
    per.get(o.market)!.add(o.source);
  }
  return Math.max(0, ...[...per.values()].map((s) => s.size));
}

/** TCGplayer's market price in US cents: the Normal printing's, else the lowest. Null when it has never sold. */
export function marketCents(t: Record<string, TcgPrice> | undefined): number | null {
  if (!t) return null;
  if (t.Normal?.market != null) return t.Normal.market;
  const vals = Object.values(t).map((p) => p.market).filter((v): v is number => v != null);
  return vals.length ? Math.min(...vals) : null;
}

/** A set of this many single cards and nothing with a kind of its own holds nothing else. */
const ONLY_CARDS = 10;

/**
 * The single cards among the products TCGplayer gave no card number: it still files a rarity or a card's type with them (a Digimon box
 * topper, Sorcery's avatars, Palworld's prototypes; 32 of 5,061 pages on 2026-12-23, and no sealed product has either). In a set of
 * nothing but such cards, one that lacks both is a card too ("Soul" of the Palworld Prototype Cards).
 */
export function singleCardIds(products: readonly Product[]): Set<number> {
  const isCard = (p: Product) => !!p.rarity || !!p.attrs.CardType;
  const cards = new Map<number, number>();
  const sealed = new Set<number>();
  for (const p of products) {
    if (isCard(p)) cards.set(p.setId, (cards.get(p.setId) ?? 0) + 1);
    else if ((p.sealedType ?? "Other") !== "Other") sealed.add(p.setId);
  }
  const onlyCards = (setId: number) => (cards.get(setId) ?? 0) >= ONLY_CARDS && !sealed.has(setId);
  return new Set(products.filter((p) => p.kind === "sealed" && (isCard(p) || onlyCards(p.setId))).map((p) => p.id));
}

export function focusCatalog(args: {
  products: Product[];
  sets: SetInfo[];
  offers: ReadonlyMap<number, readonly Offer[]>;
  tcg: Readonly<Record<number, Record<string, TcgPrice>>>;
  rule: FocusRule;
  now: Date;
  /** Slugs with Search Console demand (lib/import/demand.ts). */
  demand?: ReadonlySet<string>;
  /** Ids the last focused import kept; empty on the first run. */
  previous?: ReadonlySet<number>;
}): Product[] {
  const { products, sets, offers, tcg, rule, now, demand = new Set(), previous = new Set() } = args;
  const headline = new Set(rule.headlineTypes);
  const setById = new Map(sets.map((s) => [s.id, s]));
  const ageMonths = (s: SetInfo | undefined): number | null =>
    s?.releasedOn ? (now.getTime() - new Date(s.releasedOn).getTime()) / MONTH : null;
  const single = singleCardIds(products);
  const kept = products.filter((p) => {
    if (p.kind !== "sealed") return false;
    if (demand.has(p.slug)) return true;
    if (p.sealedType === "Insert" || single.has(p.id)) return false;
    const set = setById.get(p.setId);
    const o = offers.get(p.id) ?? [];
    const isHeadline = headline.has(p.sealedType ?? "");
    const market = marketCents(tcg[p.id]);
    const inStock = storesInOneMarket(o, true);
    // Not out yet: nothing has sold. A headline product a store lists, or TCGplayer already prices.
    if (set?.upcoming) return isHeadline && (storesInOneMarket(o, false) >= 1 || market != null);
    // Stores still stock it, whatever its age.
    if (inStock >= rule.minStores) return true;
    if (market == null || market < rule.minCents) return false;
    const age = ageMonths(set);
    if (age == null) return false;
    const limit = isHeadline ? rule.headlineMaxAgeMonths : rule.otherMaxAgeMonths;
    return age <= limit || (previous.has(p.id) && age <= limit + GRACE_MONTHS);
  });
  // A kept booster box keeps its single pack (lib/packs.ts), so the box's page can show what one pack costs. Only a pack
  // TCGplayer prices or a store lists, never a dead listing.
  const boxes = new Set(kept.map((p) => (boxStem(p) ? `${p.setId}|${boxStem(p)}` : null)).filter((x): x is string => !!x));
  const keptIds = new Set(kept.map((p) => p.id));
  const packs = products.filter((p) => {
    if (p.kind !== "sealed" || keptIds.has(p.id) || single.has(p.id) || !packStem(p) || !boxes.has(`${p.setId}|${packStem(p)}`)) return false;
    const o = offers.get(p.id) ?? [];
    return marketCents(tcg[p.id]) != null || storesInOneMarket(o, false) >= 1;
  });
  if (!packs.length) return kept;
  const all = new Set([...keptIds, ...packs.map((p) => p.id)]);
  return products.filter((p) => all.has(p.id));
}
