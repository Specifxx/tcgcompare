// Reading the singles data (server only), the ONE seam between the /singles pages and their files (owner, 2026-12-07: singles
// "all in tcgprices.app using its own design … a full import from tcgsinglesdb"). The import still runs in Specifxx/tcgsinglesdb;
// scripts/fetch-singles.sh copies its catalogue, store rows and totals into the git-ignored singles-data/ at every build, and the
// price history and TCGplayer's card details (too big to bundle) are read from that repository's raw files at the commit the
// build copied (singles-data/commit.txt), cached in memory. A missing or unreadable file gives the empty value, never an error.
import { GOOGLE_CORE_ONLY } from "../google-core";
import fs from "node:fs";
import path from "node:path";
import { cardIndexable, type CardRow, type CardSet, type DetailsFile, type HistoryFile, type Point, type SearchRow, type SetFile, type SetsFile, type TopFile } from "./cards";
import { gameBySlug, LIVE_GAMES, type Game } from "./games";
import type { BuylistFile, BuyRow } from "./zone/buylist";
import type { Listing } from "../robots-meta";

export const singlesRoot = () => process.env.SINGLES_DATA_DIR || path.join(process.cwd(), "singles-data");
const memo = new Map<string, unknown>();
const SAFE = /^[a-z0-9-]+$/;

function read<T>(file: string, fallback: T): T {
  if (memo.has(file)) return memo.get(file) as T;
  let v: T = fallback;
  try {
    v = JSON.parse(fs.readFileSync(path.join(singlesRoot(), file), "utf8")) as T;
  } catch {
    // Missing or unreadable.
  }
  if (memo.size > 400) memo.clear();
  memo.set(file, v);
  return v;
}

export interface Meta {
  generatedAt: string;
  games: Record<string, { sets: number; cards: number; priced: number; indexed: number; generatedAt: string }>;
}
export const readMeta = (): Meta => read<Meta>("meta.json", { generatedAt: "", games: {} });
/** A live game with fewer cards than this (none yet, or a stub) has no page. */
export const MIN_GAME_CARDS = 50;
export const shownGames = (): Game[] => LIVE_GAMES.filter((g) => (readMeta().games[g.slug]?.cards ?? 0) >= MIN_GAME_CARDS);
export const shownGame = (slug: string): Game | null => shownGames().find((g) => g.slug === slug) ?? null;

const EMPTY_SETS: SetsFile = { generatedAt: "", source: "", sets: [] };
export const readSets = (game: string): SetsFile => (gameBySlug(game) ? read<SetsFile>(`cards/${game}/sets.json`, EMPTY_SETS) : EMPTY_SETS);
export const readTop = (game: string): TopFile => (gameBySlug(game) ? read<TopFile>(`cards/${game}/top.json`, { top: [], up: [], down: [] }) : { top: [], up: [], down: [] });
export const readSearch = (game: string): SearchRow[] => (gameBySlug(game) ? read<SearchRow[]>(`cards/${game}/search.json`, []) : []);
export const setBySlug = (game: string, slug: string): CardSet | null => readSets(game).sets.find((s) => s.slug === slug) ?? null;
export function readSet(game: string, slug: string): CardRow[] {
  if (!gameBySlug(game) || !SAFE.test(slug)) return [];
  return read<SetFile>(`cards/${game}/sets/${slug}.json`, { slug, cards: [] }).cards;
}

/** Store rows of one set: card slug -> [store key, printing, cents, in stock, product path, day seen]. */
export type OfferRow = [string, string, number, number, string, string];
export type OffersFile = Record<string, OfferRow[]>;
export function readOffers(game: string, slug: string): OffersFile {
  if (!gameBySlug(game) || !SAFE.test(slug)) return {};
  return read<OffersFile>(`offers/${game}/${slug}.json`, {});
}
/** Card slugs of one set that a store has in stock today (any printing, priced). */
export function inStockSlugs(game: string, set: string): Set<string> {
  const out = new Set<string>();
  for (const [slug, rows] of Object.entries(readOffers(game, set))) if (rows.some((r) => r[3] === 1 && r[2] > 0)) out.add(slug);
  return out;
}
/** None while GOOGLE_CORE_ONLY (lib/google-core.ts, 2026-12-27): the singles are the longest tail of a site Google has switched off.
 *  A card page asks Google to index it: released by the import AND in stock at a store today (cards.ts, 2026-12-14). */
export function singleInGoogle(game: string, set: string, c: CardRow): boolean {
  return !GOOGLE_CORE_ONLY && cardIndexable(c) && inStockSlugs(game, set).has(c.s);
}
/** A set page asks Google to index it: it has a released card AND one of those is in stock at a store today. */
export function setInGoogle(game: string, set: CardSet): boolean {
  if (GOOGLE_CORE_ONLY || !set.indexed) return false;
  const stocked = inStockSlugs(game, set.slug);
  return stocked.size > 0 && readSet(game, set.slug).some((c) => cardIndexable(c) && stocked.has(c.s));
}
/** Who a card page asks to list it (2026-12-22). The "in stock at a store" gate is Google's: a released card without one stays open to
 *  every other engine. An unreleased card, and a game a sister site serves (`index: false`), is listed by nobody, as before. */
export function singleListing(game: Pick<Game, "slug" | "index">, set: string, c: CardRow): Listing {
  if (game.index === false || !cardIndexable(c)) return "nobody";
  return singleInGoogle(game.slug, set, c) ? "everyone" : "not-google";
}
/** The same for a set page: its first page only, and only a set that holds a released card. */
export function setListing(game: Pick<Game, "slug" | "index">, set: CardSet, firstPage: boolean): Listing {
  if (game.index === false || !set.indexed || !firstPage) return "nobody";
  return setInGoogle(game.slug, set) ? "everyone" : "not-google";
}
export const readStoreNames = (): Record<string, { name: string; base: string }> => read<{ stores?: Record<string, { name: string; base: string }> }>("stores/meta.json", {}).stores ?? {};

// ─── Unbundled files: price history and card details ─────────────────────────────────────────────────────────────────────────
const RAW = "https://raw.githubusercontent.com/Specifxx/tcgsinglesdb";
let sha: string | null = null;
const commit = (): string => {
  if (sha == null) {
    try {
      sha = fs.readFileSync(path.join(singlesRoot(), "commit.txt"), "utf8").trim();
    } catch {
      sha = "";
    }
  }
  return sha;
};
const rawMemo = new Map<string, Promise<unknown>>();
async function rawFile<T extends object>(rel: string): Promise<T> {
  const ref = /^[0-9a-f]{40}$/.test(commit()) ? commit() : "main";
  const key = `${ref}/${rel}`;
  if (!rawMemo.has(key)) {
    const p = fetch(`${RAW}/${ref}/data/${rel}`, { cache: "no-store", signal: AbortSignal.timeout(4000) })
      .then((r) => (r.ok ? (r.json() as Promise<T>) : ({} as T)))
      .catch(() => ({}) as T);
    if (rawMemo.size > 200) rawMemo.clear();
    rawMemo.set(key, p);
  }
  return rawMemo.get(key) as Promise<T>;
}
/** TCGplayer's market price history of one card: [days since HISTORY_EPOCH, cents]. */
export async function readHistory(game: string, slug: string, id: number): Promise<Point[]> {
  if (!gameBySlug(game) || !SAFE.test(slug)) return [];
  return (await rawFile<HistoryFile>(`history/${game}/${slug}.json`))[String(id)] ?? [];
}
/** The cheapest in-stock US store price of one card, one point a day (same day index). */
export async function readStoreHistory(game: string, slug: string, id: number): Promise<Point[]> {
  if (!gameBySlug(game) || !SAFE.test(slug)) return [];
  return (await rawFile<HistoryFile>(`history/_stores/${game}/${slug}.json`))[String(id)] ?? [];
}
/** TCGplayer's own fields for one card (type, HP, text, artist…). */
export async function readDetails(game: string, slug: string, id: number): Promise<[string, string][]> {
  if (!gameBySlug(game) || !SAFE.test(slug)) return [];
  return (await rawFile<DetailsFile>(`details/${game}/${slug}.json`))[String(id)] ?? [];
}
/** For tests: forget what was read. */
export const resetSinglesStore = () => {
  memo.clear();
  rawMemo.clear();
  sha = null;
};

// The sell desk's cash buy prices (data/buylist in Specifxx/tcgsinglesdb, copied by scripts/fetch-singles.sh; moved here 2026-12-08).
export function readBuylist(game: string, slug: string): BuylistFile {
  if (!gameBySlug(game) || !SAFE.test(slug)) return {};
  return read<BuylistFile>(`buylist/${game}/${slug}.json`, {});
}
export const readBuylistTop = () => read<{ set: string; setName: string; slug: string; n: string; no?: string; id: number; row: BuyRow; market: number }[]>("buylist/top.json", []);
export const readBuylistMeta = () => read<{ at: string; buyers: Record<string, { readAt: string; matched: number }> }>("buylist/meta.json", { at: "", buyers: {} });
