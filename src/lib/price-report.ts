// THE PRICE REPORT (/price-report, /price-report.csv; DECISIONS.md, 2026-12-29 "The plan for being found"): what a booster box costs in
// every card game this week and a month ago, from our own daily record of store prices. Assistants and writers quote dated tables like this
// one and rarely a shop's product page, and no other site has the figure for every game.
//
// One box's figure is the MIDDLE of its cheapest in-stock US store price over seven days, so a price that stood for a day does not move it.
// A game's figure is the middle of its standard boxes (game-study.ts `standardBoxes`: one per released set). STORE PRICES ONLY: never
// TCGplayer's, eBay's or Amazon's, and never converted, so the CSV may be given away (lib/open-data.ts).
import { historyOf, meta, priceOf, products, refCents, setById, storeLowsOf, summaryOf } from "./data";
import { boxBuyRows, standardBoxes } from "./game-study";
import { valueOn } from "./import/history";
import { LINES } from "./lines";
import { storesVsTcgplayer } from "./market-report";
import { cheapestStorePerMarket } from "./open-data";
import type { Series } from "./series";
import { dayToDate } from "./series";
import type { GameLine, Product } from "./site-types";

export const REPORT_PATH = "/price-report";
export const REPORT_CSV = "/price-report.csv";
export const WINDOW_DAYS = 7;
export const BACK_DAYS = 30;
/** Days of the seven a box must have been in stock for its figure to count. */
export const MIN_DAYS = 4;
/** Boxes a game needs with a figure on both dates before its change is stated. */
export const MIN_COMPARED = 4;
/** Stores that must have a box today before it is named as a rise or a fall: one shop's mistake is not news. */
export const MIN_STORES_NAMED = 4;

/** A named rise or fall must also sit near TCGplayer's market price on both days (a check only, never printed): a wrong listing that stood for
 *  a week is the likeliest reason for a big "change". */
export const NEAR_MARKET = [0.65, 1.5] as const;
export const nearMarket = (store: number | null, market: number | null): boolean => store != null && !!market && store / market >= NEAR_MARKET[0] && store / market <= NEAR_MARKET[1];

export function median(xs: readonly number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** The middle in-stock price of the seven days ending on `day`; null with fewer than MIN_DAYS of them. 0 in the series = sold out. */
export function weekPrice(s: Series | undefined, day: number): number | null {
  if (!s?.length) return null;
  const seen: number[] = [];
  for (let d = day - WINDOW_DAYS + 1; d <= day; d++) {
    if (d < s[0][0]) continue;
    const v = valueOn(s, d);
    if (v) seen.push(v);
  }
  return seen.length >= MIN_DAYS ? Math.round(median(seen)!) : null;
}

export const change = (now: number, was: number): number => (now / was - 1) * 100;

export interface BoxFigure { p: Product; set: string; game: string; gameSlug: string; released: string; sound: boolean; now: number; was: number | null; pct: number | null; stores: number }
export interface GameFigure { line: GameLine; boxes: number; typical: number; compared: number; pct: number | null; newest: { p: Product; cents: number } | null }
export interface PriceReport {
  through: string;
  before: string;
  games: GameFigure[];
  boxes: BoxFigure[];
  compared: number;
  pct: number | null;
  up: number;
  down: number;
  risers: BoxFigure[];
  fallers: BoxFigure[];
  beat: { compared: number; share: number; saving: number | null } | null;
}

/** Pure: one game's row from its boxes. A change is the middle of its boxes' own changes, so a new set joining cannot move it. */
export function gameFigure(line: GameLine, boxes: readonly BoxFigure[], newest: GameFigure["newest"] = null): GameFigure | null {
  if (boxes.length < MIN_COMPARED) return null;
  const pcts = boxes.flatMap((b) => (b.pct == null ? [] : [b.pct]));
  return { line, boxes: boxes.length, typical: Math.round(median(boxes.map((b) => b.now))!), compared: pcts.length, pct: pcts.length >= MIN_COMPARED ? median(pcts) : null, newest };
}

const FIRST_GAMES = ["pkm", "mtg", "op", "ygo", "rb", "lor"];

let memo: { at: string; r: PriceReport | null } | null = null;

export function priceReport(): PriceReport | null {
  const at = meta()?.updatedAt;
  if (!at) return null;
  if (memo?.at === at) return memo.r;
  const day = Math.floor(Date.parse(at) / 86_400_000);
  const newest = new Map(boxBuyRows().map((r) => [r.line.id, { p: r.box, cents: r.storeCents }]));
  const boxes: BoxFigure[] = [];
  const games: GameFigure[] = [];
  for (const line of LINES) {
    const mine: BoxFigure[] = [];
    for (const p of standardBoxes(line)) {
      const s = storeLowsOf(p).US;
      const now = weekPrice(s, day);
      if (now == null) continue;
      const was = weekPrice(s, day - BACK_DAYS);
      const h = historyOf(p);
      const set = setById(p.setId);
      mine.push({ p, set: set?.name ?? "", game: line.short, gameSlug: line.slug, released: set?.releasedOn ?? "", sound: nearMarket(now, valueOn(h, day)) && nearMarket(was, valueOn(h, day - BACK_DAYS)), now, was, pct: was == null ? null : change(now, was), stores: cheapestStorePerMarket(priceOf(p.id).offers).US?.stores ?? 0 });
    }
    boxes.push(...mine);
    const g = gameFigure(line, mine, newest.get(line.id) ?? null);
    if (g) games.push(g);
  }
  // The games most people look up first, then by how many boxes stand behind the figure.
  const rank = (g: GameFigure) => (FIRST_GAMES.includes(g.line.id) ? FIRST_GAMES.indexOf(g.line.id) : FIRST_GAMES.length);
  games.sort((a, b) => rank(a) - rank(b) || b.boxes - a.boxes);
  const both = boxes.filter((b) => b.pct != null);
  const named = both.filter((b) => b.sound && b.stores >= MIN_STORES_NAMED).sort((a, b) => b.pct! - a.pct!);
  const beat = storesVsTcgplayer(products().filter((p) => p.kind === "sealed").map((p) => ({ p, ref: refCents(p.id), best: summaryOf(p.id).best, change30d: null })), 1000);
  const r: PriceReport | null = boxes.length
    ? {
        through: dayToDate(day),
        before: dayToDate(day - BACK_DAYS),
        games,
        boxes,
        compared: both.length,
        pct: both.length >= MIN_COMPARED ? median(both.map((b) => b.pct!)) : null,
        up: both.filter((b) => b.pct! >= 1).length,
        down: both.filter((b) => b.pct! <= -1).length,
        risers: named.filter((b) => b.pct! >= 1).slice(0, 10),
        fallers: named.filter((b) => b.pct! <= -1).reverse().slice(0, 10),
        beat: beat.compared ? { compared: beat.compared, share: Math.round((beat.storeCheaper / beat.compared) * 100), saving: beat.medianSaving } : null,
      }
    : null;
  memo = { at, r };
  return r;
}

/** Black Friday to the Monday after: a month-ago price inside it was often a sale price, and the page says so. */
export const inBlackFridayWeek = (iso: string): boolean => iso.slice(5) >= "11-22" && iso.slice(5) <= "12-04";

export const moved = (p: number): string => (Math.abs(p) < 0.05 ? "unchanged" : `${p > 0 ? "up" : "down"} ${Math.abs(p).toFixed(1)}%`);

/** The games the first sentence names, in this order: the ones people ask about. */
const LEAD_GAMES = ["pkm", "mtg", "op"];

/** The first sentence, all an assistant's index keeps of the page: the price, the country, the day and who says so. */
export function reportLead(r: PriceReport, day: string, site: string, usd: (cents: number) => string): string {
  const said = LEAD_GAMES.flatMap((id) => r.games.filter((g) => g.line.id === id && g.pct != null)).map((g, i) => `${usd(g.typical)} in ${g.line.short} (${moved(g.pct!)}${i ? "" : ` in ${BACK_DAYS} days`})`);
  if (!said.length) return `What booster boxes cost at US stores on ${day}, by card game, from ${site}.`;
  const list = said.length > 1 ? `${said.slice(0, -1).join(", ")} and ${said[said.length - 1]}` : said[0];
  return `${site}, ${day}: the typical booster box at US stores costs ${list}.`;
}

const q = (v: string | number) => (/[",\r\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
export const REPORT_CSV_HEADER = ["tcgplayer_product_id", "game", "set", "product", "released", "typical_lowest_us_store_price", "change_30_days_percent", "us_stores_in_stock", "url", "date"];

export function reportCsv(r: PriceReport, site: string): string {
  const rows = r.boxes.map((b) => [b.p.id, b.game, b.set, b.p.name, b.released, (b.now / 100).toFixed(2), b.pct == null ? "" : b.pct.toFixed(1), b.stores, `${site}/card/${b.p.slug}`, r.through].map(q).join(","));
  return [REPORT_CSV_HEADER.join(","), ...rows].join("\n") + "\n";
}
