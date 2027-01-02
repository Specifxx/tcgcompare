import type { Series } from "./series";

/**
 * A shop-price series' figure a week before `through`, for My collection's "what moved this week" (lib/vault-board.ts). The series keeps a
 * point only when the price changes, 0 meaning no shop had it. Nothing when today's price is not the series' own (another basis, such as
 * TCGplayer's), when no shop had it that day, or when our record is younger than that.
 */
export function weekAgo(series: Series | undefined, cents: number, through: number): number | undefined {
  if (!series?.length || series[series.length - 1][1] !== cents) return undefined;
  let was = 0;
  for (const [day, c] of series) if (day <= through - 7) was = c;
  return was > 0 ? was : undefined;
}
