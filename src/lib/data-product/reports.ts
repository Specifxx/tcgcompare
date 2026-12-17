// TCG Prices Data reports (US$15 each, owner's card 2026-12-17): one game (or all games) over one calendar month, built
// on request from the same cleaned stores-only history the API serves (dataset.ts). Nothing is estimated: a figure needs
// the product in stock at a store at both ends of the period, and flagged spikes never count.
import { CURRENCY, MARKETS, type Market } from "@/lib/site-types";
import { historyThrough } from "@/lib/data";
import { dataGames, dataProducts, dayOf, productHistory, type DataProduct } from "./dataset";

export const REPORT_FIRST_MONTH = "2026-11";
export const REPORT_MIN_PRODUCTS = 15;

export interface Move { id: number; name: string; set: string; type: string; url: string; from: number; to: number; pct: number }
export interface MarketStat { market: Market; currency: string; tracked: number; compared: number; medianPct: number | null; up: number; down: number; restocks: number; sellouts: number }
export interface Report {
  id: string;
  game: string;
  gameName: string;
  month: string;
  title: string;
  from: string;
  to: string;
  partial: boolean;
  tracked: number;
  spikes: number;
  markets: MarketStat[];
  risers: Move[];
  fallers: Move[];
  byType: { type: string; compared: number; medianPct: number }[];
}

const monthStart = (m: string) => dayOf(`${m}-01`);
const monthEnd = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return Math.floor(Date.UTC(y, mo, 1) / 86_400_000) - 1;
};
const iso = (d: number) => new Date(d * 86_400_000).toISOString().slice(0, 10);
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};
const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/** Months with data, oldest first, up to the current one. */
export function reportMonths(through = historyThrough()): string[] {
  const out: string[] = [];
  let [y, m] = REPORT_FIRST_MONTH.split("-").map(Number);
  const last = iso(through).slice(0, 7);
  for (;;) {
    const s = `${y}-${String(m).padStart(2, "0")}`;
    if (s > last) break;
    out.push(s);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

export function reportGames(): { slug: string; name: string }[] {
  return [{ slug: "all", name: "All games" }, ...dataGames().filter((g) => g.products >= REPORT_MIN_PRODUCTS).map((g) => ({ slug: g.slug, name: g.name }))];
}

export function parseReportId(id: string): { game: string; month: string } | null {
  const m = /^([a-z0-9]+(?:-[a-z0-9]+)*)-(\d{4}-(?:0[1-9]|1[0-2]))$/.exec(id);
  if (!m || !reportGames().some((g) => g.slug === m[1]) || !reportMonths().includes(m[2])) return null;
  return { game: m[1], month: m[2] };
}

export function reportIds(): string[] {
  const months = reportMonths().reverse();
  return months.flatMap((mo) => reportGames().map((g) => `${g.slug}-${mo}`));
}

/** First and last in-stock clean value inside [a, b] (b's value is the latest clean day at or before b). */
function ends(days: { d: string; clean: number | null; flag?: string }[], a: number, b: number) {
  let first: number | null = null;
  let last: number | null = null;
  let restocks = 0;
  let sellouts = 0;
  let spikes = 0;
  let prevIn: boolean | null = null;
  for (const p of days) {
    const day = dayOf(p.d);
    if (day < a || day > b) continue;
    if (p.flag === "spike") {
      spikes++;
      continue;
    }
    const inStock = p.clean != null;
    if (prevIn === false && inStock) restocks++;
    if (prevIn === true && !inStock) sellouts++;
    prevIn = inStock;
    if (p.clean != null) {
      if (first == null) first = p.clean;
      last = p.clean;
    }
  }
  return { first, last, restocks, sellouts, spikes };
}

export function buildReport(id: string): Report | null {
  const parsed = parseReportId(id);
  if (!parsed) return null;
  const { game, month } = parsed;
  const through = historyThrough();
  const a = monthStart(month);
  const b = Math.min(monthEnd(month), through);
  const list: DataProduct[] = dataProducts(game === "all" ? null : game);
  const gameName = reportGames().find((g) => g.slug === game)!.name;
  let spikes = 0;
  const markets: MarketStat[] = [];
  const usMoves: Move[] = [];
  const typePcts = new Map<string, number[]>();
  const perMarket = new Map<Market, { tracked: number; pcts: number[]; up: number; down: number; restocks: number; sellouts: number }>();
  for (const d of list) {
    const h = productHistory(d.id) ?? {};
    for (const m of MARKETS) {
      const s = h[m];
      if (!s) continue;
      const e = ends(s.days, a, b);
      spikes += e.spikes;
      if (e.first == null && e.restocks === 0) continue;
      const st = perMarket.get(m) ?? { tracked: 0, pcts: [], up: 0, down: 0, restocks: 0, sellouts: 0 };
      st.tracked++;
      st.restocks += e.restocks;
      st.sellouts += e.sellouts;
      if (e.first != null && e.last != null) {
        const pct = (e.last / e.first - 1) * 100;
        st.pcts.push(pct);
        if (pct > 0.5) st.up++;
        else if (pct < -0.5) st.down++;
        if (m === "US") {
          (typePcts.get(d.type) ?? typePcts.set(d.type, []).get(d.type)!).push(pct);
          if (e.first >= 2000 && Math.abs(pct) >= 1) usMoves.push({ id: d.id, name: d.name, set: d.set, type: d.type, url: d.url, from: e.first, to: e.last, pct });
        }
      }
      perMarket.set(m, st);
    }
  }
  for (const m of MARKETS) {
    const st = perMarket.get(m);
    if (!st) continue;
    const med = median(st.pcts);
    markets.push({ market: m, currency: CURRENCY[m], tracked: st.tracked, compared: st.pcts.length, medianPct: med == null ? null : Math.round(med * 10) / 10, up: st.up, down: st.down, restocks: st.restocks, sellouts: st.sellouts });
  }
  const byType = [...typePcts].filter(([, v]) => v.length >= 5).map(([type, v]) => ({ type, compared: v.length, medianPct: Math.round((median(v) ?? 0) * 10) / 10 })).sort((x, y) => y.compared - x.compared);
  return {
    id,
    game,
    gameName,
    month,
    title: `${gameName} sealed prices, ${monthName(month)}`,
    from: iso(a),
    to: iso(b),
    partial: b < monthEnd(month),
    tracked: new Set(list.map((d) => d.id)).size,
    spikes,
    markets,
    risers: [...usMoves].sort((x, y) => y.pct - x.pct).slice(0, 25),
    fallers: [...usMoves].sort((x, y) => x.pct - y.pct).slice(0, 25),
    byType,
  };
}
