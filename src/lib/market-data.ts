// What /market and /releases show, for all six markets at once: a page is one copy for everyone and the browser picks the market.
import { SITE } from "@/site.config";
import { CURRENCY, MARKETS, type Market, type Product, type SetInfo } from "./site-types";
import { historyThrough, meta, priceOf, products, sets, storeLowsOf } from "./data";
import { preorderSetList, sealedInSet } from "./hubs";
import { shortName } from "./names";
import { isPreorder, longDate, preorderPath, todayIso } from "./preorders";
import { biggestMoves, cameBack, TALLY_STORES, weekPct, weekTally, type WeekTally } from "./market-board";

const NOT_A_SHOP = new Set(["ebay", "tcgplayer", "amazon"]);
export interface ShopPrice { cents: number; stores: number; currency: string }

/** A product's lowest in-stock shop price in a market and how many shops have it: never TCGplayer, eBay or Amazon. */
export function shopPrice(id: number, m: Market): ShopPrice | null {
  const rows = priceOf(id).offers.filter((o) => o.market === m && o.inStock && !o.stale && o.currency === CURRENCY[m] && !NOT_A_SHOP.has(o.source));
  if (!rows.length) return null;
  return { cents: Math.min(...rows.map((o) => o.cents)), stores: new Set(rows.map((o) => o.source)).size, currency: CURRENCY[m] };
}
export const shopPrices = (id: number): Partial<Record<Market, ShopPrice>> =>
  Object.fromEntries(MARKETS.map((m) => [m, shopPrice(id, m)] as const).filter(([, p]) => p));

/** "2 January 2027", the day the prices were read. */
export const dayRead = (): string | null => (meta()?.updatedAt ? longDate(meta()!.updatedAt.slice(0, 10)) : null);

const MULTI = (SITE.lines ?? []).length > 1;
export const gameOf = (s: SetInfo) => (MULTI ? SITE.lines!.find((l) => l.id === s.line) ?? null : null);
/** The plain product of a type: the shortest name, never the collector edition filed beside it. */
const plain = (list: readonly Product[], type: string) => list.filter((p) => p.sealedType === type).sort((a, b) => a.name.length - b.name.length)[0] ?? null;
const SET_ROWS = MULTI ? 24 : 12;

export interface BoardItem extends ShopPrice { slug: string; name: string; image: string | null; pct: number | null }
export interface BoardRow { cells: (BoardItem | null)[]; inStock: number; products: number }
export interface MarketView { inStock: number; tracked: number; tally: WeekTally | null; rows: (BoardRow | null)[]; moves: BoardItem[]; back: BoardItem[] }
export interface BoardSet { slug: string; name: string; game: string | null; image: string | null; upcoming: boolean }

/** The board's sets: the newest on a site of one game, the ones most shops have on a site of many. */
function boardSets(): { s: SetInfo; items: Product[] }[] {
  const all = sets().map((s) => ({ s, items: sealedInSet(s.id) })).filter((x) => x.items.length && x.s.releasedOn);
  if (!MULTI) return all.sort((a, b) => b.s.releasedOn!.localeCompare(a.s.releasedOn!)).slice(0, SET_ROWS);
  const since = todayIso(Date.now() - 365 * 86_400_000);
  const shops = (x: { items: Product[] }) => Math.max(0, ...x.items.map((p) => new Set(priceOf(p.id).offers.filter((o) => o.inStock && !NOT_A_SHOP.has(o.source)).map((o) => o.source)).size));
  return all.filter((x) => x.s.releasedOn! >= since).map((x) => ({ x, n: shops(x) })).sort((a, b) => b.n - a.n).slice(0, SET_ROWS).map(({ x }) => x);
}

export function marketBoard(): { types: string[]; sets: BoardSet[]; by: Record<Market, MarketView> } {
  const rows = boardSets();
  const through = historyThrough();
  // The booster box, then the two other kinds of product most of these sets have.
  const count = new Map<string, number>();
  for (const { items } of rows) for (const t of new Set(items.map((p) => p.sealedType))) if (t && t !== "Other" && t !== "Booster Box") count.set(t, (count.get(t) ?? 0) + 1);
  const types = ["Booster Box", ...[...count].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => t)];
  const sealed = products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert");
  const item = (p: Product | null, m: Market): BoardItem | null => {
    const s = p && shopPrice(p.id, m);
    return p && s ? { ...s, slug: p.slug, name: shortName(p.name), image: p.image ?? null, pct: weekPct(storeLowsOf(p)[m], through, s.cents) } : null;
  };
  const view = (m: Market): MarketView => {
    const live = sealed.map((p) => ({ p, i: item(p, m) })).filter((x): x is { p: Product; i: BoardItem } => !!x.i);
    const wide = live.filter((x) => x.i.stores >= TALLY_STORES);
    const have = new Set(live.map((x) => x.p.id));
    return {
      inStock: live.length,
      tracked: sealed.length,
      tally: weekTally(wide.map((x) => x.i.pct)),
      rows: rows.map(({ items }) => {
        const n = items.filter((p) => have.has(p.id)).length;
        return n ? { cells: types.map((t) => item(plain(items, t), m)), inStock: n, products: items.length } : null;
      }),
      moves: biggestMoves(wide.filter((x) => x.i.cents >= 1000).map((x) => x.i)),
      back: live.filter((x) => cameBack(storeLowsOf(x.p)[m], through)).sort((a, b) => b.i.stores - a.i.stores || b.i.cents - a.i.cents).slice(0, 6).map((x) => x.i),
    };
  };
  return {
    types,
    sets: rows.map(({ s, items }) => ({ slug: s.slug, name: s.name, game: gameOf(s)?.short ?? null, image: (plain(items, "Booster Box")?.image ?? items.find((p) => p.image)?.image) ?? null, upcoming: isPreorder(s) })),
    by: Object.fromEntries(MARKETS.map((m) => [m, view(m)])) as Record<Market, MarketView>,
  };
}

export interface Release { key: string; date: string; name: string; href: string; image: string | null; kind: string; game: { short: string; href: string } | null; products: { name: string; href: string }[]; more: number; lead: string | null; prices: Partial<Record<Market, ShopPrice>> }

/** Days a set stays under "Just released". */
export const RECENT_DAYS = 120;
const release = (s: SetInfo, pages: ReadonlySet<number>): Release => {
  const items = sealedInSet(s.id);
  const lead = plain(items, "Booster Box") ?? items[0] ?? null;
  const g = gameOf(s);
  return {
    key: String(s.id),
    date: s.releasedOn!,
    name: s.name,
    // Its pre-order page while it has one, then the set's own.
    href: pages.has(s.id) ? preorderPath(s) : `/sets/${s.slug}`,
    image: (lead?.image ?? items.find((p) => p.image)?.image) ?? null,
    kind: items.length ? `${items.length} sealed product${items.length === 1 ? "" : "s"}` : "No sealed product listed yet",
    game: g ? { short: g.short, href: `/games/${g.slug}` } : null,
    products: items.slice(0, 4).map((p) => ({ name: shortName(p.name), href: `/card/${p.slug}` })),
    more: Math.max(0, items.length - 4),
    lead: lead ? shortName(lead.name) : null,
    prices: lead ? shopPrices(lead.id) : {},
  };
};

/** Coming (dated), coming with no day yet, and out in the last RECENT_DAYS. A set needs a sealed product or a pre-order page. */
export function releases(today = todayIso()): { coming: Release[]; undated: string[]; recent: Release[] } {
  const pages = new Set(preorderSetList(today).map((s) => s.id));
  const listed = sets().filter((s) => pages.has(s.id) || sealedInSet(s.id).length > 0);
  const since = todayIso(Date.parse(`${today}T00:00:00Z`) - RECENT_DAYS * 86_400_000);
  return {
    coming: listed.filter((s) => s.releasedOn && s.releasedOn > today).map((s) => release(s, pages)),
    undated: listed.filter((s) => s.upcoming && !s.releasedOn).map((s) => s.name),
    recent: listed.filter((s) => s.releasedOn && s.releasedOn <= today && s.releasedOn >= since && sealedInSet(s.id).length).map((s) => release(s, pages)),
  };
}
