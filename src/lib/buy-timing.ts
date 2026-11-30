// "Is now a good time to buy <product>?" on the product page (owner, 2026-11-30, after Google's core update: "make sure your
// content answers the next question someone has"). Answered only from the product's own committed store-price history
// (data/store-lows, the cheapest in-stock US store price per day, change-only points, 0 = none in stock) as a position
// against the last 30 days' median and low. Never a forecast, never TCGplayer, eBay or Amazon, never converted, and no
// answer at all when the history is too thin. Pure: tests/buy-timing.test.ts.
import type { Series } from "./series";

export const TIMING_DAYS = 30;
/** Days with a price in the window before the question is asked at all. */
export const TIMING_MIN_DAYS = 7;

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
};

/** The value in force on each of the last `days` days up to `today` (a change-only series), null where unknown or 0. */
export function dailyValues(series: Series, today: number, days = TIMING_DAYS): (number | null)[] {
  const out: (number | null)[] = [];
  let i = 0;
  let cur: number | null = null;
  const pts = [...series].sort((a, b) => a[0] - b[0]);
  for (let d = today - days + 1; d <= today; d++) {
    while (i < pts.length && pts[i][0] <= d) cur = pts[i++][1];
    out.push(cur && cur > 0 ? cur : null);
  }
  return out;
}

export interface TimingInput {
  heading: string;
  /** The US store-low series (US cents). */
  series: Series;
  today: number;
  /** Today's cheapest in-stock US store offer, never a marketplace. */
  now: { cents: number; store: string } | null;
  money: (cents: number) => string;
}

export function buyTiming(i: TimingInput): { q: string; a: string } | null {
  if (!i.now) return null;
  const vals = dailyValues(i.series, i.today).filter((v): v is number => v != null);
  if (vals.length < TIMING_MIN_DAYS) return null;
  const med = median(vals);
  const lo = Math.min(...vals);
  const now = i.now.cents;
  const pct = Math.round((Math.abs(now - med) / med) * 100);
  const where = pct < 3 ? `about the same as the median of the last ${TIMING_DAYS} days (${i.money(med)})` : `${pct}% ${now < med ? "below" : "above"} the median of the last ${TIMING_DAYS} days (${i.money(med)})`;
  const floor = now <= lo ? ", and the lowest it has been in that time" : `; the lowest in that time was ${i.money(lo)}`;
  return {
    q: `Is now a good time to buy ${i.heading}?`,
    a: `Today's cheapest US store price, ${i.money(now)} at ${i.now.store}, is ${where}${floor}. This is what US stores asked each day, from our daily price checks; it does not predict the next price.`,
  };
}
