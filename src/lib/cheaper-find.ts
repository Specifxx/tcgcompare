// "WE FOUND THIS CHEAPER" (owner, 2026-12-28: "tailor ads for them, that slide into the page … we found this product on eBay for you for
// much cheaper"). For a sealed product this visitor already opened: one real listing, on eBay or (US) TCGplayer, that is clearly under the
// cheapest shop. DexCompare and MTG Compare have the same rules on their engine's price band.
// GET /api/cheaper lists a market's finds, for the "Suggested for you" panel (components/SuggestedForYou.tsx): no pop-up of its own.
//
//   • Real in-stock listings the import holds: never an estimate, a search, a pre-order or a reference price.
//   • Against the cheapest of at least two shops with it in stock, in the shops' own currency, never converted.
//   • Never under 75% of the shops' median: that is another product more often than a bargain.
//   • eBay must beat every shop AND TCGplayer, its postage stated and counted. TCGplayer adds postage at its checkout, and the line
//     says so.
//   • What a browser opened never leaves it (suggest-panel.ts SEEN_KEY): everybody in a market is sent the same list, and the browser
//     picks from it.
// Pure, apart from the one fetch at the end.
import { sameSet, withoutThisPage } from "./suggest-panel";

export const CHEAPER = {
  MIN_PCT: 10,
  MIN_CENTS: 200,
  /** Shops that must have it in stock: one dear shop alone says nothing about what it costs. */
  MIN_SHOPS: 2,
  OF_MEDIAN: 0.75,
  /** Finds a market's list holds at most. */
  LIST: 80,
  /** A listing older than this is not offered, whatever a cache still holds. */
  MAX_AGE_MS: 36 * 3600_000,
  /** Finds that open the panel, before its usual suggestions. */
  LEAD: 3,
} as const;

export interface CheaperFind {
  venue: "ebay" | "tcgplayer";
  slug: string;
  name: string;
  imageUrl: string | null;
  /** Our tagged link to the listing. */
  href: string;
  /** What the buyer pays there, known postage included. */
  totalCents: number;
  /** 0 is free postage; null is added at the checkout (TCGplayer). */
  postageCents: number | null;
  shopCents: number;
  shopName: string;
  savePct: number;
  currency: string;
  /** ISO time the listing was read. */
  checkedAt: string;
}

/** One in-stock row of a product in one market. */
export interface CheaperRow {
  kind: "shop" | "ebay" | "tcgplayer";
  name: string;
  cents: number;
  postageCents: number | null;
  url: string;
  checkedAt: string;
}

const total = (r: CheaperRow) => r.cents + (r.postageCents ?? 0);
const cheapest = (rows: readonly CheaperRow[]) => rows.reduce<CheaperRow | null>((m, r) => (!m || total(r) < total(m) ? r : m), null);

/** The find among a product's in-stock rows of one market, or null; `href` is still the listing's bare address. Pure. */
export function cheaperOf(rows: readonly CheaperRow[], p: Pick<CheaperFind, "slug" | "name" | "imageUrl" | "currency">): CheaperFind | null {
  const of = (k: CheaperRow["kind"]) => rows.filter((r) => r.kind === k && r.cents > 0 && !!r.url);
  const shops = of("shop").sort((a, b) => a.cents - b.cents);
  if (shops.length < CHEAPER.MIN_SHOPS) return null;
  const shop = shops[0];
  const mid = shops.length >> 1;
  const median = shops.length % 2 ? shops[mid].cents : (shops[mid - 1].cents + shops[mid].cents) / 2;
  const tcg = cheapest(of("tcgplayer"));
  const ebay = cheapest(of("ebay").filter((r) => r.postageCents != null));
  const score = (r: CheaperRow | null): CheaperFind | null => {
    if (!r || r.cents < median * CHEAPER.OF_MEDIAN) return null;
    const save = shop.cents - total(r);
    const savePct = Math.floor((save / shop.cents) * 100);
    if (save < CHEAPER.MIN_CENTS || savePct < CHEAPER.MIN_PCT) return null;
    return { ...p, venue: r.kind === "ebay" ? "ebay" : "tcgplayer", href: r.url, totalCents: total(r), postageCents: r.postageCents, shopCents: shop.cents, shopName: shop.name, savePct, checkedAt: r.checkedAt };
  };
  return (ebay && (!tcg || total(ebay) < total(tcg)) ? score(ebay) : null) ?? score(tcg);
}

/** Still recent enough to show. */
export function findIsFresh(f: Pick<CheaperFind, "checkedAt">, now: number): boolean {
  const at = Date.parse(f.checkedAt);
  return Number.isFinite(at) && now - at <= CHEAPER.MAX_AGE_MS;
}

export type FindWhy = "opened" | "set" | "popular";

/**
 * The market's finds in the order this visitor should see them: products they opened, then other products of the sets they opened, then
 * the rest; the largest saving first inside each. Never the product whose page this is, never one read too long ago. Pure.
 */
export function orderFinds(finds: readonly CheaperFind[], seen: readonly string[], path: string, now: number): (CheaperFind & { why: FindWhy })[] {
  const why = (f: CheaperFind): FindWhy => (seen.includes(f.slug) ? "opened" : seen.some((s) => sameSet(s, f.slug)) ? "set" : "popular");
  const place: Record<FindWhy, number> = { opened: 0, set: 1, popular: 2 };
  return withoutThisPage(finds, path)
    .filter((f) => findIsFresh(f, now))
    .map((f) => ({ ...f, why: why(f) }))
    .sort((a, b) => place[a.why] - place[b.why] || b.savePct - a.savePct);
}

/** "33% under the cheapest shop, postage included" / "12% under the cheapest shop, before postage". */
export function cheaperNote(f: Pick<CheaperFind, "savePct" | "postageCents">): string {
  return `${f.savePct}% under the cheapest shop, ${f.postageCents == null ? "before postage" : "postage included"}`;
}

/** What a find says in the panel's narrow row: "15% under shops", and what its price says about shipping. */
export function findLine(f: Pick<CheaperFind, "savePct" | "postageCents">): { note: string; ship: string } {
  return { note: `${f.savePct}% under shops`, ship: f.postageCents == null ? "+ shipping" : "shipped" };
}

/**
 * The panel's list with this visitor's finds in front (`finds` as orderFinds gives them), a product or listing never twice, and the line
 * under its title: it speaks of what they viewed only when the first find is that very product, or one of its set. Pure.
 */
export function withFinds<T extends { key: string; href: string }>(finds: readonly (CheaperFind & { why: FindWhy })[], rest: readonly T[], tile: (f: CheaperFind) => T): { items: T[]; lead?: string } {
  const top = finds.filter((f) => f.imageUrl).slice(0, CHEAPER.LEAD);
  if (!top.length) return { items: [...rest] };
  const keys = new Set(top.map((f) => f.slug));
  const hrefs = new Set(top.map((f) => f.href));
  return {
    items: [...top.map(tile), ...rest.filter((t) => !keys.has(t.key) && !hrefs.has(t.href))],
    lead: { opened: "What you viewed, for less", set: "Like what you viewed, for less", popular: "Found under the shops' prices" }[top[0].why],
  };
}

const lists = new Map<string, Promise<CheaperFind[]>>();
/** The market's list, asked for once a page load. A failure is an empty list. */
export function loadFinds(market: string): Promise<CheaperFind[]> {
  let p = lists.get(market);
  if (!p) {
    p = fetch(`/api/cheaper?m=${market}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { finds?: CheaperFind[] } | null) => j?.finds ?? [])
      .catch(() => []);
    lists.set(market, p);
  }
  return p;
}
