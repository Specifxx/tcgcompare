// What the eBay pass spends on first (owner, 2026-12-09: "the hottest and most-clicked products"): this site's own buy clicks and
// product-page views from data/demand.json (scripts/pull-demand.sh), as a score per product id for planEbayRefresh's clicks30d.
// Buy clicks count most (28-day clicks + the last 7 days' again, as on DexCompare and MTG Compare); a page view is a tenth of a click.
import type { Product } from "@/lib/site-types";

export interface DemandFile {
  clicks?: Record<string, readonly number[] | undefined>;
  views?: Record<string, readonly number[] | undefined>;
}

export const RECENT_CLICK_WEIGHT = 2;
export const VIEW_WEIGHT = 0.1;

export function demandScores(d: DemandFile | null | undefined, products: readonly Pick<Product, "id" | "slug">[]): Map<number, number> {
  const out = new Map<number, number>();
  for (const p of products) {
    const c = d?.clicks?.[p.slug];
    const v = d?.views?.[`/card/${p.slug}`];
    const score = (Number(c?.[0]) || 0) + RECENT_CLICK_WEIGHT * (Number(c?.[1]) || 0) + VIEW_WEIGHT * (Number(v?.[0]) || 0);
    if (score > 0) out.set(p.id, score);
  }
  return out;
}

/** WargameCompare's Pacific days with eBay calls (its public data/ebay.json), or null when it can't be read. */
export async function readWargameDays(fetchImpl: typeof fetch = fetch): Promise<string[] | null> {
  try {
    const res = await fetchImpl("https://raw.githubusercontent.com/Specifxx/wargamecompare/main/data/ebay.json", { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return null;
    const calls = ((await res.json()) as { calls?: Record<string, number> }).calls ?? {};
    return Object.keys(calls).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && (calls[k] ?? 0) > 0);
  } catch {
    return null;
  }
}
