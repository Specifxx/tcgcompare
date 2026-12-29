import { asiaShop } from "./shops";
import type { Edition } from "./match";

/** One shop's price for one box, as data/public/asia.json holds it. */
export interface AsiaRow {
  /** The English product's slug, or "cn:<id>" for a box printed in Simplified Chinese. */
  slug: string;
  ed: Edition;
  shop: string;
  /** The shop's own currency: whole yen or won, cents of a dollar. */
  price: number;
  stock: boolean;
  url: string;
  img?: string;
  title: string;
}
export interface AsiaFile {
  at: string;
  /** When each shop was last read to the end. */
  seen: Record<string, string>;
  stopped: Record<string, string>;
  rows: AsiaRow[];
}
export const ASIA_MAX_AGE_H = 72;

/** No new booster box of these games costs less than this anywhere: a lower figure is a pack, a deposit or a typing error. */
const FLOOR: Record<string, number> = { JPY: 2_500, KRW: 15_000, USD: 2_000, CAD: 2_000 };
const curOf = (r: AsiaRow) => asiaShop(r.shop)?.currency ?? "";
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

/** One row a shop, box and edition (the cheapest in stock), nothing under the floor, and with three or more shops in one currency nothing
 *  under 40% or over 250% of the middle price. Rules may only refuse. */
export function vetRows(all: AsiaRow[]): { rows: AsiaRow[]; dropped: AsiaRow[] } {
  const dropped: AsiaRow[] = [];
  const best = new Map<string, AsiaRow>();
  for (const r of all) {
    if (r.price < (FLOOR[curOf(r)] ?? Infinity)) {
      dropped.push(r);
      continue;
    }
    const k = `${r.slug}|${r.ed}|${r.shop}`;
    const o = best.get(k);
    if (!o || (r.stock && !o.stock) || (r.stock === o.stock && r.price < o.price)) best.set(k, r);
  }
  const groups = new Map<string, AsiaRow[]>();
  for (const r of best.values()) {
    const k = `${r.slug}|${r.ed}|${curOf(r)}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const rows: AsiaRow[] = [];
  for (const g of groups.values()) {
    const live = g.filter((r) => r.stock).map((r) => r.price);
    const mid = live.length >= 3 ? median(live) : 0;
    for (const r of g) (mid && (r.price < mid * 0.4 || r.price > mid * 2.5) ? dropped : rows).push(r);
  }
  rows.sort((a, b) => (a.slug + a.ed + a.shop < b.slug + b.ed + b.shop ? -1 : 1));
  return { rows, dropped };
}
