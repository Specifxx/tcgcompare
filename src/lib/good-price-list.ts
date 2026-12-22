// The checker's top 200 (lib/good-price.ts): sealed products ranked most likely to earn first (lib/home-demand.ts, the home page's
// ranking: page views and buy clicks from data/demand.json, stores in stock, paid rows, price, release), kept while the product page is
// indexable and 2+ stores have it in stock. Read from the committed files once per server instance.
import type { Product } from "./site-types";
import { indexSignals, products, setById, summaryOf } from "./data";
import { cardIndexable } from "./indexing";
import { rankProducts } from "./home-demand";
import { GOOD_PRICE_MIN_STORES, GOOD_PRICE_TOP, topForChecker } from "./good-price";
import { shortName } from "./names";

/** HELD OUT OF GOOGLE (owner's card, 2026-12-21, SEO audit): Google has marked TCG Prices down site-wide (about one impression a day
 *  since 6 Dec) for thin, repeated pages, and these 200 template pages repeat each product page's prices. Every checker page is
 *  `noindex, follow` and out of the sitemap; all stay live and linked from the hub. Turn this back on once TCG Prices earns Google
 *  impressions again (the weekly GSC read), and the top 200 return to the index and the sitemap as built. */
export const GOOD_PRICE_PAGES_IN_GOOGLE = false;

let cache: Product[] | null = null;

export function goodPriceTop(): Product[] {
  if (cache) return cache;
  // The summary's count is cheap (no per-set shard) and never smaller than the store count: a first cut before the ranking.
  const pool = products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert" && summaryOf(p.id).inStockSources >= GOOD_PRICE_MIN_STORES);
  const ranked = rankProducts(pool);
  const picked: Product[] = [];
  for (const p of ranked) {
    if (picked.length >= GOOD_PRICE_TOP) break;
    const s = indexSignals(p);
    const [hit] = topForChecker([{ slug: p.slug, inStockStores: s.storeOffers, indexable: cardIndexable(p, s, setById(p.setId)) }], 1);
    if (hit) picked.push(p);
  }
  cache = picked;
  return picked;
}

let slugs: Set<string> | null = null;
/** Is this product one of the checker's top 200 (an indexable checker page, in the sitemap)? */
export function inGoodPriceTop(slug: string): boolean {
  slugs ??= new Set(goodPriceTop().map((p) => p.slug));
  return slugs.has(slug);
}

/** Does this checker page ask to be indexed (and go in the sitemap)? Only the top 200, and only while GOOD_PRICE_PAGES_IN_GOOGLE. */
export function goodPriceIndexable(slug: string): boolean {
  return GOOD_PRICE_PAGES_IN_GOOGLE && inGoodPriceTop(slug);
}

/** The checker pages in the sitemap: none while GOOD_PRICE_PAGES_IN_GOOGLE is off. */
export const goodPriceSitemap = (): Product[] => (GOOD_PRICE_PAGES_IN_GOOGLE ? goodPriceTop() : []);

/** The picker's list: [slug, short name, set name], small enough to ship to the browser (200 rows). */
export function goodPricePicks(): [string, string, string][] {
  return goodPriceTop().map((p) => [p.slug, shortName(p.name), setById(p.setId)?.name ?? ""]);
}
