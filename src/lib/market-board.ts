// /market (owner, 2027-01-02): the week at the shops in one page. It reads the shops' own lowest in-stock price a day (data/store-lows:
// change points, 0 = no shop had it), never TCGplayer, eBay or Amazon, and never further back than the free week. Pure.
import type { Series } from "./series";
import { MARKET_LABEL, type Market } from "./site-types";

/** A market inside a sentence: "the US", "Canada". */
export const marketIn = (m: Market): string => (m === "US" || m === "UK" ? `the ${m}` : MARKET_LABEL[m]);

export const BOARD_DAYS = 7;
/** A move smaller than this is the same price. */
export const LEVEL_PCT = 1;
/** Shops that must have a product today for it to count in the tally or the moves: one shop's price is not a market's. */
export const TALLY_STORES = 2;
/** A week's move past this is a listing that changed, not a price. */
export const MAX_MOVE_PCT = 40;

/** The lowest shop price on a day, 0 where no shop had it, null before the first read. */
export function lowOn(s: Series, day: number): number | null {
  let v: number | null = null;
  for (const [d, c] of s) {
    if (d > day) break;
    v = c;
  }
  return v;
}

/** Percent against a week ago (one decimal), or null where no shop had it then. `now` is the page's own price, so the two agree. */
export function weekPct(s: Series | undefined, through: number, now: number | null): number | null {
  const then = s ? lowOn(s, through - BOARD_DAYS) : null;
  return now && then ? Math.round((1000 * (now - then)) / then) / 10 : null;
}

/** No shop had it on some day of the last week, and one does now. */
export function cameBack(s: Series | undefined, through: number): boolean {
  if (!s || !lowOn(s, through)) return false;
  for (let d = through - 1; d >= through - BOARD_DAYS; d--) if (lowOn(s, d) === 0) return true;
  return false;
}

export interface WeekTally { compared: number; cheaper: number; dearer: number; level: number }
/** How many products cost less, more and the same as a week ago. Null when nothing can be compared yet. */
export function weekTally(pcts: readonly (number | null)[]): WeekTally | null {
  const t: WeekTally = { compared: 0, cheaper: 0, dearer: 0, level: 0 };
  for (const p of pcts) {
    if (p == null) continue;
    t.compared++;
    if (p <= -LEVEL_PCT) t.cheaper++;
    else if (p >= LEVEL_PCT) t.dearer++;
    else t.level++;
  }
  return t.compared ? t : null;
}

/** The week's largest falls and rises, a few of each. */
export function biggestMoves<T extends { pct: number | null }>(rows: readonly T[], n = 3): T[] {
  const real = rows.filter((r) => r.pct != null && Math.abs(r.pct) >= LEVEL_PCT && Math.abs(r.pct) <= MAX_MOVE_PCT);
  const by = [...real].sort((a, b) => a.pct! - b.pct!);
  return [...by.filter((r) => r.pct! < 0).slice(0, n), ...by.filter((r) => r.pct! > 0).reverse().slice(0, n)];
}
