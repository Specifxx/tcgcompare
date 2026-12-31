// "See what's moving before you buy" (owner, 2026-12-28; components/home/HomeMoving.tsx): the home page's one section of moving prices, up to
// seven boards of real products. Pure: the page hands in the market's prepared Gold file, its deals and its restocks, and nothing here reads a
// price from anywhere else. A visitor without a plan reads the first two rows of each Gold tool, as in the Premium block this replaced;
// deals, drops and restocks are free.
import { money } from "./format";
import { previewOf, viewOf, type GoldFile, type ToolId, type ViewRow } from "./gold-tools";
import { shortName } from "./names";
import { PLAN_SITE } from "./plan-config";

export const MOVING_ROWS = 4;
/** A board with fewer real products than this is not drawn. */
export const MOVING_MIN = 3;
const FREE_ROWS = 2;

export type MovingId = "cases" | "movers" | "vanishing-stock" | "price-gaps" | "savings" | "price-drops" | "back";
export interface MovingRow {
  slug: string;
  title: string;
  sub: string | null;
  img: string | null;
  price: string;
  /** What moved, in a few words: "+34%", "9 → 4 stores". */
  badge: string;
}
export interface MovingBoard {
  id: MovingId;
  label: string;
  line: string;
  /** Rows readable without the Gold plan; null: every row. */
  free: number | null;
  all: { href: string; text: string };
  rows: MovingRow[];
}
/** A product from the page's own data: its price today in this market, in its own currency. */
export interface MovingItem {
  slug: string;
  name: string;
  set: string | null;
  image: string | null;
  cents: number;
  currency: string;
}
export interface MovingData {
  /** Big ticket cases (lib/big-ticket.ts), each with its price a box where the count is known. */
  cases?: readonly (MovingItem & { boxes: number | null; /** A US$ price shown outside the US. */ abroad: boolean })[];
  gold: GoldFile | null;
  /** `pct` below TCGplayer's market price in the US, below the middle store elsewhere (`vs`). */
  savings: readonly (MovingItem & { pct: number })[];
  vs: "market" | "stores";
  backs: readonly MovingItem[];
}

const slugOf = (href: string | null) => /\/card\/([a-z0-9-]+)$/.exec(href ?? "")?.[1] ?? null;
const whole = (pct: string) => pct.replace(/\.\d+%$/, "%");
/** The US pages say "$"; the prepared file writes "US$". */
const local = (price: string) => price.replace(/^US\$/, "$");

type Made = Pick<MovingRow, "price" | "badge">;
const fromFile = (rows: readonly ViewRow[], make: (cells: string[]) => Made): MovingRow[] =>
  rows.flatMap((r) => {
    const slug = slugOf(r.href);
    return slug ? [{ slug, title: shortName(r.title), sub: r.sub, img: r.img, ...make(r.cells.map((c) => local(c.v))) }] : [];
  });

const GOLD: { id: ToolId & MovingId; label: string; line: string; text: string; make: (cells: string[]) => Made }[] = [
  { id: "movers", label: "Movers", line: "Up the most in the last 7 days", text: "Open Movers", make: ([now, week]) => ({ price: now, badge: whole(week) }) },
  { id: "vanishing-stock", label: "Vanishing stock", line: "Selling out across stores in the last 14 days", text: "Open Vanishing Stock", make: ([stores, , now]) => ({ price: now, badge: `${stores} stores` }) },
  { id: "price-gaps", label: "Price gaps", line: "One store far below all the others", text: "Open Price Gaps", make: ([now, , under]) => ({ price: now, badge: `${under} under typical` }) },
];

const plain = (i: MovingItem, badge: string, price = money(i.cents, i.currency)): MovingRow => ({ slug: i.slug, title: i.name, sub: i.set, img: i.image, price, badge });

export function movingBoards(d: MovingData): MovingBoard[] {
  const out: MovingBoard[] = [];
  // First (owner, 2026-12-31: "a big push for big ticket items worth $600+ like cases").
  if (d.cases) out.push({ id: "cases", label: "Cases", line: "The big ones: sealed cases shoppers open most", free: null, all: { href: "/sealed/case", text: "All cases" }, rows: d.cases.map((c) => plain(c, c.boxes ? `${c.boxes} boxes` : "Sealed case", `${c.abroad ? "US" : ""}${money(c.cents, c.currency)}`)) });
  for (const g of d.gold ? GOLD : []) out.push({ id: g.id, label: g.label, line: g.line, free: FREE_ROWS, all: { href: PLAN_SITE.toolHref(g.id), text: g.text }, rows: fromFile(previewOf(g.id, d.gold!).rows, g.make) });
  out.push({
    id: "savings",
    label: "Biggest savings",
    line: d.vs === "market" ? "Stores asking less than TCGplayer's market price" : "Below what the other stores ask",
    free: null,
    all: { href: "/tools/deal-finder", text: "All deals" },
    rows: d.savings.map((s) => plain(s, `${s.pct}% under ${d.vs === "market" ? "market" : "typical"}`)),
  });
  // Falls in the stores' own cheapest price, from the same prepared file; the week's full list of price moves is a free page.
  if (d.gold)
    out.push({ id: "price-drops", label: "Price drops", line: "Cheaper than a week ago", free: null, all: { href: "/movers", text: "All price moves" }, rows: fromFile(viewOf("movers", d.gold, { dir: "down", limit: MOVING_ROWS * 2 }).rows, ([now, week]) => ({ price: now, badge: whole(week) })) });
  out.push({ id: "back", label: "Back in stock", line: "Sold out at a store, open again this week", free: null, all: { href: "/restocks", text: "Everything back in stock" }, rows: d.backs.map((b) => plain(b, "Back in stock")) });
  return out.map((b) => ({ ...b, rows: b.rows.slice(0, MOVING_ROWS) })).filter((b) => b.rows.length >= MOVING_MIN);
}

/** Which board stands in the middle for how far the section has travelled up the window: 0 as it comes into view, 1 as it leaves. */
export function boardAt(progress: number, count: number): number {
  return Math.max(0, Math.min(count - 1, Math.floor(progress * count)));
}
