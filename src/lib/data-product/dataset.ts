// TCG Prices Data: what a paying customer gets (DECISIONS.md "TCG Prices Data"). The stores-only daily history of the
// cheapest in-stock price per sealed product and market (data/store-lows, written by the daily import), cleaned of
// spikes and labelled (clean.ts). Same source rules as the free open data (lib/open-data.ts): never a TCGplayer, eBay,
// Amazon or partner-feed price, never a store name or link, never converted between currencies. TCGplayer's product id
// is only the join key.
import { historyThrough, products, setById, storeLowsOf } from "@/lib/data";
import { lineOfSet, LINES } from "@/lib/lines";
import { SITE_URL } from "@/lib/site";
import { CURRENCY, MARKETS, type Market, type Product } from "@/lib/site-types";
import { cleanDaily, type DailyPoint } from "./clean";

export interface DataProduct {
  id: number;
  slug: string;
  name: string;
  game: string;
  gameSlug: string;
  set: string;
  type: string;
  releasedOn: string | null;
  markets: Market[];
  url: string;
}

let cache: { list: DataProduct[]; byId: Map<number, { p: Product; d: DataProduct }> } | null = null;

function load() {
  if (cache) return cache;
  const list: DataProduct[] = [];
  const byId = new Map<number, { p: Product; d: DataProduct }>();
  for (const p of products()) {
    if (p.kind !== "sealed" || p.sealedType === "Insert") continue;
    const set = setById(p.setId);
    const line = lineOfSet(set);
    if (!set || !line) continue;
    const lows = storeLowsOf(p);
    const markets = MARKETS.filter((m) => lows[m]?.length);
    if (!markets.length) continue;
    const d: DataProduct = { id: p.id, slug: p.slug, name: p.name, game: line.name, gameSlug: line.slug, set: set.name, type: p.sealedType ?? "Other", releasedOn: set.releasedOn, markets, url: `${SITE_URL}/card/${p.slug}` };
    list.push(d);
    byId.set(p.id, { p, d });
  }
  list.sort((a, b) => a.gameSlug.localeCompare(b.gameSlug) || a.set.localeCompare(b.set) || a.name.localeCompare(b.name));
  cache = { list, byId };
  return cache;
}

export const dataProducts = (game?: string | null): DataProduct[] => (game ? load().list.filter((d) => d.gameSlug === game) : load().list);
export const dataProduct = (id: number) => load().byId.get(id)?.d ?? null;
export const dataGames = () => LINES.filter((l) => load().list.some((d) => d.gameSlug === l.slug)).map((l) => ({ slug: l.slug, name: l.name, products: load().list.filter((d) => d.gameSlug === l.slug).length }));

export const isMarket = (v: unknown): v is Market => typeof v === "string" && (MARKETS as string[]).includes(v);
export const dayOf = (isoDate: string) => Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);

/** The labelled daily series for one product, per market (all its markets unless one is named). */
export function productHistory(id: number, market?: Market | null, fromIso?: string | null): Partial<Record<Market, { currency: string; days: DailyPoint[] }>> | null {
  const hit = load().byId.get(id);
  if (!hit) return null;
  const lows = storeLowsOf(hit.p);
  const through = historyThrough();
  const from = fromIso && /^\d{4}-\d{2}-\d{2}$/.test(fromIso) ? dayOf(fromIso) : undefined;
  const out: Partial<Record<Market, { currency: string; days: DailyPoint[] }>> = {};
  for (const m of market ? [market] : hit.d.markets) if (lows[m]?.length) out[m] = { currency: CURRENCY[m], days: cleanDaily(lows[m], through, from) };
  return out;
}

export const HISTORY_CSV_HEADER = ["tcgplayer_product_id", "game", "set", "product", "product_type", "market", "currency", "date", "cheapest_store_price_raw", "cheapest_store_price_clean", "flag"];

const q = (v: string | number) => {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const money = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2));

/** Long-format CSV of every product's labelled daily history in a game (or every game). */
export function historyCsv(game: string | null): string {
  const lines = [HISTORY_CSV_HEADER.join(",")];
  for (const d of dataProducts(game)) {
    const h = productHistory(d.id) ?? {};
    for (const m of MARKETS) {
      const s = h[m];
      if (!s) continue;
      for (const p of s.days) lines.push([d.id, d.game, d.set, d.name, d.type, m, s.currency, p.d, money(p.raw), money(p.clean), p.flag ?? ""].map(q).join(","));
    }
  }
  return lines.join("\n") + "\n";
}

export const DATA_NOTE =
  "Cheapest in-stock store price per sealed product and market, per day, in the market's own currency. Stores only: no TCGplayer, eBay or Amazon price. raw = what the cheapest store charged; clean = raw unless flagged. flag spike = under 60% or over 167% of the 15-day median and gone within 3 days; out_of_stock = no store had it.";

export interface DataMeta {
  source: string;
  note: string;
  through: string;
  licence: string;
  docs: string;
}
export const dataMeta = (tier: string | null): DataMeta => ({
  source: SITE_URL,
  note: DATA_NOTE,
  through: new Date(historyThrough() * 86_400_000).toISOString().slice(0, 10),
  licence: tier === "pro" ? "TCG Prices Data Pro licence: commercial use, credit TCG Prices, no resale of raw files" : tier === "analyst" ? "TCG Prices Data Analyst licence: internal use, publish figures with credit, no redistribution" : "CC BY 4.0 (latest prices only)",
  docs: `${SITE_URL}/data/docs`,
});
