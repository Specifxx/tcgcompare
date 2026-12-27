// Today's cheapest store price against the Black Friday weekend's (Friday 27 to Monday 30 November 2026), per game and country, from
// the daily record of store prices (data/store-lows): what the Boxing Day guide answers with. Stores only, each country in its own
// money, never converted. A gap of 40% or more either way is left out: it is more often a changed listing than a price.
// The counting is pure (tests/black-friday-check.test.ts); the tables read the committed files.
import { meta, products, setById, storeLowsOf } from "./data";
import { boxBuyRows } from "./game-study";
import { escapeHtml } from "./html";
import { LINES } from "./lines";
import { money } from "./format";
import { shortName } from "./names";
import type { GameLine } from "./site-types";

const dayNo = (iso: string): number => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const FROM = dayNo("2026-11-27");
const TO = dayNo("2026-11-30");
const MAX_GAP = 0.4;
/** Fewer products than this in a country says nothing about a game there. */
const MIN_PRODUCTS = 15;

export type Lows = readonly (readonly [number, number])[];

/** The weekend's lowest price and the last one recorded, or null when either is missing (0 = nothing in stock). Change-only points. */
export function thenAndNow(points: Lows | undefined): { then: number; now: number } | null {
  const now = points?.[points.length - 1]?.[1];
  if (!points || !now) return null;
  let then = 0;
  points.forEach(([day, cents], i) => {
    const until = i + 1 < points.length ? points[i + 1][0] - 1 : Infinity;
    if (cents > 0 && day <= TO && until >= FROM) then = then ? Math.min(then, cents) : cents;
  });
  return then && Math.abs(now / then - 1) < MAX_GAP ? { then, now } : null;
}

const COUNTRIES = [["US", "US"], ["UK", "UK"], ["CA", "Canada"], ["AU", "Australia"]] as const;
type Country = (typeof COUNTRIES)[number][0];
export interface Tally { lower: number; same: number; higher: number }
const total = (t: Tally): number => t.lower + t.same + t.higher;
/** The share that costs no more now than it did over Black Friday, in whole percent. */
export const noDearer = (t: Tally): number => Math.round((100 * (t.lower + t.same)) / total(t));

let memo: { at: string | undefined; byLine: Map<string, Record<Country, Tally>>; all: Record<Country, Tally> } | null = null;
const none = (): Record<Country, Tally> => Object.fromEntries(COUNTRIES.map(([c]) => [c, { lower: 0, same: 0, higher: 0 }])) as Record<Country, Tally>;

function tallies() {
  const at = meta()?.updatedAt;
  if (memo && memo.at === at) return memo;
  const byLine = new Map<string, Record<Country, Tally>>();
  const all = none();
  for (const p of products()) {
    const line = p.kind === "sealed" ? setById(p.setId)?.line : null;
    if (!line) continue;
    const lows = storeLowsOf(p);
    for (const [c] of COUNTRIES) {
      const x = thenAndNow(lows[c]);
      if (!x) continue;
      const key = x.now < x.then ? "lower" : x.now > x.then ? "higher" : "same";
      if (!byLine.has(line)) byLine.set(line, none());
      byLine.get(line)![c][key]++;
      all[c][key]++;
    }
  }
  return (memo = { at, byLine, all });
}

const gameLink = (l: GameLine) => `<a href="/games/${l.slug}">${escapeHtml(l.short)}</a>`;

/** Per game: the share of its sealed products that cost no more now than over Black Friday weekend, by country; the most compared first. */
export function blackFridayTable(): string {
  const { byLine } = tallies();
  const rows = LINES.flatMap((line) => {
    const t = byLine.get(line.id);
    return t && total(t.US) >= MIN_PRODUCTS ? [{ line, t }] : [];
  }).sort((a, b) => total(b.t.US) - total(a.t.US));
  if (!rows.length) return "";
  const cell = (t: Tally) => (total(t) >= MIN_PRODUCTS ? `${noDearer(t)}% <small>of ${total(t)}</small>` : "—");
  const tr = rows.map(({ line, t }) => `<tr><td>${gameLink(line)}</td>${COUNTRIES.map(([c]) => `<td>${cell(t[c])}</td>`).join("")}</tr>`).join("");
  return `<table><thead><tr><th>Game</th>${COUNTRIES.map(([, n]) => `<th>${n}</th>`).join("")}</tr></thead><tbody>${tr}</tbody></table>`;
}

/** Each game's newest booster box in stock: its cheapest US store price now and over Black Friday weekend. */
export function blackFridayBoxes(): string {
  const tr = boxBuyRows()
    .flatMap((r) => {
      const x = thenAndNow(storeLowsOf(r.box).US);
      if (!x) return [];
      const d = Math.round((x.now / x.then - 1) * 100);
      return [`<tr><td>${gameLink(r.line)}</td><td><a href="/card/${r.box.slug}">${escapeHtml(shortName(r.box.name))}</a></td><td><b>${money(x.now)}</b></td><td>${money(x.then)}</td><td>${d === 0 ? "About the same" : d < 0 ? `${-d}% less` : `${d}% more`}</td></tr>`];
    })
    .join("");
  return tr ? `<table><thead><tr><th>Game</th><th>Newest box in stock</th><th>Cheapest US store now</th><th>Black Friday weekend</th><th>Now</th></tr></thead><tbody>${tr}</tbody></table>` : "";
}

/** One figure for a sentence: {{bf:US}} "71%", {{bf:US:n}} "3,000", {{bf:US:lower}} the share that costs less. Unknown: empty. */
export function blackFridayFact(country: string, what?: string): string {
  const t = tallies().all[country as Country];
  if (!t || !total(t)) return "";
  if (what === "n") return total(t).toLocaleString("en-US");
  if (what === "lower") return `${Math.round((100 * t.lower) / total(t))}%`;
  if (what === "higher") return `${Math.round((100 * t.higher) / total(t))}%`;
  return what ? "" : `${noDearer(t)}%`;
}
