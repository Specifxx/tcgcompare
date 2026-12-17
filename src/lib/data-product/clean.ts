// TCG Prices Data: outlier cleaning for the stores-only daily series (owner, 2026-12-17: "some of our prices are not
// right, we have spikes and outliers here and there"). Pure, so tests pin it and the API, exports and reports share it.
//
// A day is a SPIKE when the cheapest store price that day is under 60% or over 167% of the median of the in-stock days
// around it (seven each side, at least four of them), AND the odd price lasts three days or fewer. A move that holds
// longer is a real price change and is kept. Spikes are never "fixed" with an invented number: the clean value is null
// and the day carries flag "spike", so a buyer sees exactly what was dropped and why. Raw values always ship beside it.
import type { Series } from "@/lib/series";

export const SPIKE_LOW = 0.6;
export const SPIKE_HIGH = 1 / 0.6;
export const SPIKE_WINDOW = 7;
export const SPIKE_MIN_NEIGHBOURS = 4;
export const SPIKE_MAX_RUN = 3;

export type DayFlag = "spike" | "out_of_stock";
export interface DailyPoint {
  /** ISO date (UTC). */
  d: string;
  /** What the cheapest in-stock store charged that day, in the market's own cents; null when no store had it in stock. */
  raw: number | null;
  /** raw, unless the day is flagged; null then. */
  clean: number | null;
  flag?: DayFlag;
}

const iso = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

/** Pure: a change-point series ([day, cents], 0 = none in stock) as one value per day from its first point to `through`. */
export function expandDaily(series: Series | undefined, through: number, from?: number): { day: number; cents: number | null }[] {
  if (!series?.length) return [];
  const out: { day: number; cents: number | null }[] = [];
  let j = 0;
  let cur: number | null = null;
  const start = Math.max(series[0][0], from ?? -Infinity);
  for (let d = series[0][0]; d <= through; d++) {
    while (j < series.length && series[j][0] <= d) {
      cur = series[j][1] > 0 ? series[j][1] : null;
      j++;
    }
    if (d >= start) out.push({ day: d, cents: cur });
  }
  return out;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Pure: flags spikes on a daily run of values (null = out of stock). Returns one flag (or null) per day. */
export function spikeFlags(values: readonly (number | null)[]): boolean[] {
  const cand = values.map((x, i) => {
    if (x == null) return false;
    const nb: number[] = [];
    for (let k = Math.max(0, i - SPIKE_WINDOW); k <= Math.min(values.length - 1, i + SPIKE_WINDOW); k++) {
      const v = values[k];
      if (k !== i && v != null && v !== x) nb.push(v);
    }
    if (nb.length < SPIKE_MIN_NEIGHBOURS) return false;
    const r = x / median(nb);
    return r < SPIKE_LOW || r > SPIKE_HIGH;
  });
  // A run of flagged days at one level longer than SPIKE_MAX_RUN is a real move, not a spike.
  const out = [...cand];
  let i = 0;
  while (i < out.length) {
    if (!out[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < out.length && out[j + 1] && values[j + 1] === values[i]) j++;
    if (j - i + 1 > SPIKE_MAX_RUN) for (let k = i; k <= j; k++) out[k] = false;
    i = j + 1;
  }
  return out;
}

/** Pure: the labelled daily series a buyer gets. `from` trims the start (the series still uses earlier days as context). */
export function cleanDaily(series: Series | undefined, through: number, from?: number): DailyPoint[] {
  const all = expandDaily(series, through);
  const flags = spikeFlags(all.map((p) => p.cents));
  const out: DailyPoint[] = [];
  all.forEach((p, i) => {
    if (from != null && p.day < from) return;
    if (p.cents == null) out.push({ d: iso(p.day), raw: null, clean: null, flag: "out_of_stock" });
    else if (flags[i]) out.push({ d: iso(p.day), raw: p.cents, clean: null, flag: "spike" });
    else out.push({ d: iso(p.day), raw: p.cents, clean: p.cents });
  });
  return out;
}
