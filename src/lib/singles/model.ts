// What the /singles pages draw, built from the singles files (lib/singles/store.ts) in TCG Prices' own shapes, so a single card
// uses the same price table, chart, tiles and quick view as a sealed product (owner, 2026-12-07: "everything uses tcgprices.app
// quickview etc."). Server only.
import type { Offer } from "@/lib/site-types";
import type { Series } from "@/lib/series";
import { cardValue, HISTORY_EPOCH, searchCards, tcgplayerCardUrl, type CardRow, type CardSet, type Point, type SearchHit } from "./cards";
import { readOffers, readSearch, readSets, readStoreNames, shownGames } from "./store";
import type { Game } from "./games";
import { cardImage, cardPath } from "./format";

/** Days from 1970-01-01 to the singles history epoch: its day index + this = TCG Prices' Series day. */
export const EPOCH_OFFSET = Math.floor(Date.parse(`${HISTORY_EPOCH}T00:00:00Z`) / 86_400_000);
export const toSeries = (pts: readonly Point[]): Series => pts.filter((p) => p[1] > 0).map(([d, c]) => [d + EPOCH_OFFSET, c]);

/** Printings, most valuable first. */
export const printingsOf = (c: Pick<CardRow, "p">): [string, number][] =>
  Object.entries(c.p)
    .filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0)
    .sort((a, b) => b[1] - a[1]);

/**
 * A card's price rows as TCG Prices offers: TCGplayer's market price (the headline printing, US$) and every independent US store
 * that lists it Near Mint (the singles crawl's rows, each store's own price). eBay is the price table's own pinned search row.
 */
export function cardOffers(g: Game, set: CardSet, c: CardRow): Offer[] {
  const names = readStoreNames();
  const rows = (readOffers(g.slug, set.slug)[c.s] ?? []).filter((r) => names[r[0]]);
  const value = cardValue(c.p);
  const head = printingsOf(c)[0]?.[0];
  const out: Offer[] = [];
  if (value != null) out.push({ source: "tcgplayer", market: "US", currency: "USD", cents: value, inStock: true, url: tcgplayerCardUrl(c.id), title: c.n, printing: head });
  for (const [key, printing, cents, inStock, productPath, seen] of rows) {
    const base = names[key].base.replace(/\/+$/, "");
    const u = new URL(`${base}/products/${productPath}`);
    u.searchParams.set("utm_source", "tcgprices.app");
    out.push({ source: key, market: "US", currency: "USD", cents, inStock: !!inStock, url: u.toString(), title: `${c.n} (Near Mint${printing && printing !== "Normal" ? `, ${printing}` : ""})`, printing, checkedAt: seen });
  }
  return out;
}

/** The pinned eBay row's search: "<game> <card> <set> <number>". */
export const cardEbayQuery = (g: Game, set: CardSet, c: CardRow) => `${g.short} ${c.n} ${set.name}${c.no ? ` ${c.no}` : ""}`.replace(/\s+/g, " ").trim();

// ─── The quick view's key for a single card ──────────────────────────────────────────────────────────────────────────────────
// A tile's data-qv is a slug; a single card's is "s~<game>~<set>~<card>" (every part is [a-z0-9-], so "~" never occurs in one).
export const singleQv = (game: string, set: string, card: string) => `s~${game}~${set}~${card}`;
export function parseSingleQv(slug: string): { game: string; set: string; card: string } | null {
  const m = /^s~([a-z0-9-]+)~([a-z0-9-]+)~([a-z0-9-]+)$/.exec(slug);
  return m ? { game: m[1], set: m[2], card: m[3] } : null;
}

// ─── Tiles ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface SingleTileData {
  href: string;
  qv: string;
  name: string;
  sub: string;
  img: string;
  cents: number | null;
  rel?: "nofollow";
  /** A 7-day change, for a mover. */
  change?: number;
}
export function tileOf(game: string, setSlug: string, setName: string, c: { s: string; n: string; no: string; id: number; v?: number; p?: CardRow["p"] }, rel?: "nofollow"): SingleTileData {
  return {
    href: cardPath(game, setSlug, c.s),
    qv: singleQv(game, setSlug, c.s),
    name: c.n,
    sub: [setName, c.no ? `#${c.no}` : ""].filter(Boolean).join(" · "),
    img: cardImage(c.id, 400),
    cents: c.v ?? (c.p ? cardValue(c.p) : null) ?? null,
    rel,
  };
}

// ─── Search across the games ─────────────────────────────────────────────────────────────────────────────────────────────────
export interface GameHit extends SearchHit {
  game: string;
}
export function searchSingles(query: string, game: string | null, limit: number): { hits: GameHit[]; total: number } {
  const games = shownGames().filter((g) => !game || g.slug === game);
  let total = 0;
  const hits: GameHit[] = [];
  for (const g of games) {
    const sets = new Map(readSets(g.slug).sets.map((s) => [s.slug, { name: s.name, abbr: s.abbr }]));
    const r = searchCards(readSearch(g.slug), sets, query, limit);
    total += r.total;
    hits.push(...r.hits.map((h) => ({ ...h, game: g.slug })));
  }
  // Each game's list is already best-first; interleave by rank, then value.
  const ranked = hits.map((h, i) => ({ h, rank: i % limit })).sort((a, b) => a.rank - b.rank || b.h.v - a.h.v).map((x) => x.h);
  return { hits: games.length > 1 ? ranked.slice(0, limit) : hits, total };
}
