// The free public price file (competitor scan, 2026-11-08; Scryfall's model: free data, credited with a link, is
// how a price site gets used by bots, deck tools and blogs). Served as the static file /prices.json
// (src/app/prices.json/route.ts), built once per deploy, so no function runs for it and only a release changes it.
//
// INDEPENDENT STORES' OWN PRICES ONLY (owner, 2026-12-29): never TCGplayer, eBay or Amazon, whose prices are not ours to hand on, and
// never converted. A product no store has in stock in a market has no price there. Our own collection page keeps valuing by the price
// our product pages show: /collection-prices.json.
import { SITE } from "@/site.config";
import { buildAlertFeed, lowestByMarket, type AlertFeed } from "./alert-feed";
import { historyThrough, priceOf, products, storeLowsOf } from "./data";
import { weekAgo } from "./week-ago";
import { SITE_URL } from "./site";
import { CURRENCY, MARKETS, type Offer } from "./site-types";

export interface PriceApi {
  version: 1;
  source: string;
  home: string;
  licence: string;
  attribution: { text: string; url: string; html: string };
  generatedAt: string;
  /** market code to ISO 4217 currency */
  currency: Record<string, string>;
  products: { id: string; name: string; prices: Record<string, { cents: number; url: string }> }[];
}

export const PRICE_API_PATH = "/prices.json";

export function attributionHtml(siteUrl = SITE_URL, siteName = SITE.name): string {
  return `<a href="${siteUrl}">Prices from ${siteName}</a>`;
}

/** Pure: the public file from the priced items (tests feed it a fixture). */
export function priceApiFrom(feed: Pick<AlertFeed, "items">, siteUrl: string, siteName: string, now: Date): PriceApi {
  const products = Object.entries(feed.items)
    .map(([id, it]) => ({
      id,
      name: it.n,
      prices: Object.fromEntries(Object.entries(it.p).map(([m, cents]) => [m, { cents: cents as number, url: siteUrl + it.u.replace("{r}", m.toLowerCase()) }])),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    version: 1,
    source: siteName,
    home: siteUrl,
    licence: `Free for any use, including commercial, if you show a visible link to ${siteUrl} wherever the prices appear.`,
    attribution: { text: `Prices from ${siteName}`, url: siteUrl, html: attributionHtml(siteUrl, siteName) },
    generatedAt: now.toISOString(),
    currency: Object.fromEntries(MARKETS.map((m) => [m, CURRENCY[m]])),
    products,
  };
}

const NOT_A_STORE = /^(tcgplayer|ebay|amazon|cardmarket)/i;

/** Pure: the feed's items at the cheapest independent store's price; an item with no offers of its own (a launch alert) is left out. */
export function storeItems(items: AlertFeed["items"], offers: Map<string, Offer[]>): AlertFeed["items"] {
  const out: AlertFeed["items"] = {};
  for (const [id, it] of Object.entries(items)) {
    const p = lowestByMarket((offers.get(id) ?? []).filter((o) => !NOT_A_STORE.test(o.source)));
    if (Object.keys(p).length) out[id] = { ...it, p };
  }
  return out;
}

export function buildPriceApi(now = new Date()): PriceApi {
  const offers = new Map<string, Offer[]>(products().map((p) => [String(p.id), priceOf(p.id).offers]));
  return priceApiFrom({ items: storeItems(buildAlertFeed(now).items, offers) }, SITE_URL, SITE.name, now);
}

/**
 * What /collection and the profile value a member's items by: the price our own product pages show, TCGplayer's included.
 * For our pages only: not offered for reuse, not open to other origins, and no document points to it.
 */
export function buildCollectionPrices(now = new Date()): { products: { id: string; u: string; prices: Record<string, { cents: number; w?: number }> }[] } {
  const lows = new Map(products().map((p) => [String(p.id), () => storeLowsOf(p)]));
  const through = historyThrough();
  return {
    products: Object.entries(buildAlertFeed(now).items).map(([id, it]) => {
      const was = lows.get(id)?.() ?? {};
      return {
        id,
        u: it.u,
        prices: Object.fromEntries(
          Object.entries(it.p).map(([m, cents]) => {
            const w = weekAgo(was[m], cents as number, through);
            return [m, w ? { cents: cents as number, w } : { cents: cents as number }];
          }),
        ),
      };
    }),
  };
}
