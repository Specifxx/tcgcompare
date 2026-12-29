// The homepage's sealed hero (SITE.homeSealedHero): booster boxes and pre-orders
// as the first, biggest thing on the page, on the sites whose money comes from
// sealed (YGO Compare, 2026-11-03: ~96% of its affiliate earnings were sealed
// and pre-order rows). DECISIONS.md, "Sealed hero on the homepage".
//
// Pages are cached for everyone, so this sends every market's cheapest store
// and the visitor's market is picked in the browser (components/home/SealedShelf.tsx).
// Prices are each market's own stores in its own currency, never converted;
// eBay, Amazon and TCGplayer are never "the cheapest store" here. A saving is
// shown only when it is real: the cheapest store against the middle in-stock
// store of that market (3+ stores), or in the US against TCGplayer's market
// price, inside bounds that rule out a wrong match.
import { SITE } from "@/site.config";
import { CURRENCY, MARKETS, type Market, type Product } from "@/lib/site-types";
import { featureMin, priceOf, products, refCents, releaseSetOf } from "@/lib/data";
import { featuredSealed, preorderSetList, sealedInSet } from "@/lib/hubs";
import { popularBoxes } from "@/lib/popular-boxes";
import { lineOfSet } from "@/lib/lines";
import { imageAt } from "@/lib/image";
import { isPreorder, preorderPath } from "@/lib/preorders";
import { shortName } from "@/lib/names";
import { rankProducts } from "@/lib/home-demand";

const NOT_A_STORE = new Set(["ebay", "amazon", "tcgplayer"]);
const STORE_NAME: Record<string, string> = Object.fromEntries(SITE.stores.map((s) => [s.key, s.name]));

// Only what a card draws (2026-11-13): every field here is sent to every visitor, once in the HTML's data and once per market. The
// store's link, the eBay listing and the store count were sent and never read (a card is one link to the product, where the price
// table has them), about 1.2 kB a product.
export interface HeroPrice {
  cents: number;
  currency: string;
  store: string;
  /** In-stock (or pre-order) stores in this market. */
  stores: number;
  /** Percent saved, and against what; null when no honest comparison exists. */
  saving: { pct: number; vs: "stores" | "tcgplayer" } | null;
  preorder: boolean;
}

export interface HeroItem {
  id: number;
  slug: string;
  name: string;
  set: string | null;
  /** The game's short name ("Pokémon"), so a shelf that mixes games says which. */
  game: string | null;
  image: string | null;
  /** The release date when the product's set is still on pre-order. */
  releasesOn: string | null;
  prices: Partial<Record<Market, HeroPrice>>;
}

export interface SealedHeroData {
  featured: HeroItem[];
  preorders: { name: string; href: string; releasesOn: string | null; items: HeroItem[] }[];
}

export function storeSaving(cheapest: number, others: number[], tcgCents: number | null, market: Market): HeroPrice["saving"] {
  if (others.length >= 3) {
    const c = [...others].sort((a, b) => a - b);
    const mid = c.length >> 1;
    const median = c.length % 2 ? c[mid] : Math.round((c[mid - 1] + c[mid]) / 2);
    const pct = Math.round((1 - cheapest / median) * 100);
    // Over 45% under the middle store is likelier a wrong match than a sale.
    if (pct >= 5 && pct <= 45) return { pct, vs: "stores" };
  }
  if (market === "US" && tcgCents && tcgCents >= 500) {
    const pct = Math.round((1 - cheapest / tcgCents) * 100);
    if (pct >= 3 && pct <= 45) return { pct, vs: "tcgplayer" };
  }
  return null;
}

export function heroItem(p: Product): HeroItem {
  const set = releaseSetOf(p);
  const pre = set ? isPreorder(set) : false;
  const tcg = refCents(p.id);
  const prices: HeroItem["prices"] = {};
  for (const m of MARKETS) {
    const best = new Map<string, { cents: number; preorder: boolean }>();
    for (const o of priceOf(p.id).offers) {
      if (o.market !== m || o.currency !== CURRENCY[m] || NOT_A_STORE.has(o.source)) continue;
      if (!o.inStock && !o.preorder) continue;
      const had = best.get(o.source);
      if (!had || o.cents < had.cents) best.set(o.source, { cents: o.cents, preorder: !!o.preorder });
    }
    if (!best.size) continue;
    const list = [...best.entries()].sort((a, b) => a[1].cents - b[1].cents);
    const [source, top] = list[0];
    prices[m] = {
      cents: top.cents,
      currency: CURRENCY[m],
      store: STORE_NAME[source] ?? source,
      stores: list.length,
      saving: storeSaving(top.cents, list.map(([, o]) => o.cents), tcg, m),
      preorder: top.preorder || pre,
    };
  }
  return {
    id: p.id,
    slug: p.slug,
    name: shortName(p.name),
    set: set?.name ?? null,
    game: lineOfSet(set)?.short ?? null,
    image: imageAt(p.image, "400w"),
    releasesOn: pre ? set?.releasedOn ?? null : null,
    prices,
  };
}

/** A booster box case by its name ("... Booster Box Case", "... Booster Display Case", "... Booster Case"), never a deck or tin case. */
export const isBoxCase = (p: Pick<Product, "sealedType" | "name">) => p.sealedType === "Case" && /booster (box |display )?case$/i.test(p.name.trim());

/**
 * Cases beside their boxes (owner, 2026-12-18: "Lets just change it to boxes ... and cases - cases are important"): after each box,
 * its own case (the box's name + " Case") when a store sells it, so the shelf reads box, case, box, case. A box with no case on
 * sale keeps its place alone.
 */
export function withSetCases(boxes: readonly HeroItem[], sold: (i: HeroItem) => boolean): HeroItem[] {
  const ids = new Set(boxes.map((b) => b.id));
  const out: HeroItem[] = [];
  for (const b of boxes) {
    out.push(b);
    const box = products().find((p) => p.id === b.id);
    if (!box || box.sealedType !== "Booster Box") continue;
    // Its own case: the box's name with " Case" after it (a Collector box never gets a Play case).
    const want = `${box.name.trim()} case`.toLowerCase();
    const c = products().find((p) => p.setId === box.setId && !ids.has(p.id) && isBoxCase(p) && p.name.trim().toLowerCase() === want && sold(heroItem(p)));
    if (c) {
      ids.add(c.id);
      out.push(heroItem(c));
    }
  }
  return out;
}

const PREORDER_TYPES = new Set(["Booster Box", "Display", "Collection", "Special Edition", "Tin", "Box"]);

/** The hero's products: the homepage shelf, then each set on pre-order with its boxes. Only products some store sells. */
// Eight boxes: two full rows of the home shelf's four-across grid (it was seven in a swipeable row until 2026-11-13).
export function sealedHero(featuredCount = 8, preorderSetsMax = 2, perSet = 4): SealedHeroData {
  const sold = (i: HeroItem) => Object.keys(i.prices).length > 0;
  // The most in-demand booster boxes across every game (lib/popular-boxes.ts); the newest boxes fill any gap.
  const demanded = popularBoxes(featuredCount + 2);
  const taken = new Set(demanded.map((p) => p.id));
  const boxes = [...demanded, ...featuredSealed(featuredCount + 4).filter((p) => !taken.has(p.id))].map(heroItem).filter(sold);
  const featured = withSetCases(boxes, sold).slice(0, featuredCount);
  const preorders = preorderSetList()
    .filter((s) => isPreorder(s))
    .map((s) => ({
      name: s.name,
      href: preorderPath(s),
      releasesOn: s.releasedOn ?? null,
      items: rankProducts(
        sealedInSet(s.id)
        .filter((p) => p.sealedType !== "Booster Pack" && p.sealedType !== "Case" && (PREORDER_TYPES.has(p.sealedType ?? "") || /box|display/i.test(p.name)))
        .filter((p) => { const r = refCents(p.id); return r == null || r >= featureMin(); }),
      )
        .map(heroItem)
        .filter(sold)
        .slice(0, perSet),
    }))
    .filter((s) => s.items.length > 0)
    .slice(0, preorderSetsMax);
  return { featured, preorders };
}
