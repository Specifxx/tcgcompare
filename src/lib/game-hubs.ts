// Per-game views of the catalogue for multi-game sites (SITE.lines): the
// /games hubs and the homepage's game tiles. Empty on single-game sites.
import { CORE_LIST_MIN, CORE_TYPE_HUBS, GOOGLE_CORE_ONLY } from "./google-core";
import type { GameLine, Product, SetInfo } from "@/lib/site-types";
import { byValue, products, refCents, sets, summaryOf, releaseSetOf } from "@/lib/data";
import { shortName } from "@/lib/names";
import type { HubItem } from "@/lib/hub-snippet";
import { LINES } from "@/lib/lines";
import { NOT_GOOGLE_SEALED_HUBS, SEALED_ORDER, SEALED_PLURAL } from "@/lib/hubs";
import { SISTER_RANKED_LINES } from "@/lib/indexing";
import type { Listing } from "@/lib/robots-meta";
import { slugify } from "@/lib/slug";

/** A product as the hub snippets read it (lib/hub-snippet.ts): its name, type, release, TCGplayer market and best offers. */
export function hubItem(p: Product): HubItem {
  const s = releaseSetOf(p);
  return { name: shortName(p.name), sealedType: p.sealedType, releasedOn: s?.releasedOn ?? null, upcoming: !!s?.upcoming, tcgCents: refCents(p.id), best: summaryOf(p.id).best };
}

/** Every sealed product of a game (never an insert), for its hub's snippet. */
export function gameSealed(line: GameLine): Product[] {
  const ids = new Set(sets().filter((s) => s.line === line.id && s.productCount > 0).map((s) => s.id));
  return products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert" && ids.has(p.setId));
}

export interface GameView {
  line: GameLine;
  sets: SetInfo[];
  sealed: number;
  newest: SetInfo | null;
  /** The game's most valuable sealed products with a photo (the homepage tile's fan). */
  topSealed: Product[];
  boxes: Product[];
  /** Starter decks and decks, newest set first. */
  decks: Product[];
}

const memo = new Map<string, GameView>();
export function gameView(line: GameLine): GameView {
  const hit = memo.get(line.id);
  if (hit) return hit;
  const own = sets().filter((s) => s.line === line.id && s.productCount > 0);
  const ids = new Set(own.map((s) => s.id));
  const mine = products().filter((p) => ids.has(p.setId));
  const released = (p: Product) => { const s = releaseSetOf(p); return s && !s.upcoming ? s.releasedOn ?? "" : null; };
  const boxes = mine
    .filter((p) => p.kind === "sealed" && p.sealedType === "Booster Box" && released(p) !== null && refCents(p.id) != null)
    .sort((a, b) => released(b)!.localeCompare(released(a)!) || (refCents(b.id) ?? 0) - (refCents(a.id) ?? 0));
  const sealed = mine.filter((p) => p.kind === "sealed" && p.sealedType !== "Insert");
  const decks = sealed
    .filter((p) => /deck/i.test(p.sealedType ?? "") && released(p) !== null)
    .sort((a, b) => released(b)!.localeCompare(released(a)!));
  const view: GameView = {
    line,
    sets: own,
    sealed: sealed.length,
    newest: own.find((s) => !s.upcoming && sealed.some((p) => p.setId === s.id && p.sealedType === "Booster Box")) ?? own.find((s) => !s.upcoming) ?? null,
    topSealed: byValue(sealed.filter((p) => p.image && (p.sealedType === "Booster Box" || p.sealedType === "Case"))).slice(0, 12),
    boxes: boxes.slice(0, 12),
    decks: decks.slice(0, 12),
  };
  memo.set(line.id, view);
  return view;
}

/** Every game with a product today, in SITE.lines order (the biggest markets first). */
export const gameViews = (): GameView[] => LINES.map(gameView).filter((v) => v.sealed > 0);

// One game's sealed products by product type (/games/<game>/<type>): a Fusion World player never wades through Union Arena or
// Digimon boxes (owner, 2026-11-09). A hub exists for any type the game has products in; it is indexed, listed in the sitemap and
// linked from a menu only with GAME_TYPE_MIN products (a thin one is noindex).
export const GAME_TYPE_MIN = 3;

/** Games whose type hubs stay out of Google. Yu-Gi-Oh!'s were (page scorecard 2026-11-30: YGO Compare ranked Yu-Gi-Oh! sealed,
 *  /games/yugioh/booster-pack sat at position 50.9); since YGO Compare merged here (owner, 2026-12-09) this site is Yu-Gi-Oh!'s,
 *  so none is held out. Cardfight!! Vanguard is held out too (page scorecard 2026-12-07: /games/cardfight-vanguard/booster-box,
 *  44 impressions, position 39.8, 0 clicks, verdict noindex). Kept as the switch for any game whose type hubs rank past page 3. */
export const NOINDEX_TYPE_HUB_LINES: ReadonlySet<string> = new Set<string>(["cfv"]);

const SISTER_TYPES: ReadonlySet<string> = new Set(["elite-trainer-box", "bundle", "commander-deck", "blister-pack"]);
/** Who a game's type hub asks to list it. The types added on 26 Dec 2026 (SISTER_TYPES) stay out of Google for a game a sister
 *  site ranks for (Pokémon's Elite Trainer Boxes are DexCompare's, Magic's Commander decks MTG Compare's). */
export function typeHubListing(lineId: string, items: number, slug = ""): Listing {
  if (items < GAME_TYPE_MIN || NOINDEX_TYPE_HUB_LINES.has(lineId)) return "nobody";
  if (SISTER_TYPES.has(slug) && SISTER_RANKED_LINES.has(lineId)) return "not-google";
  if (!GOOGLE_CORE_ONLY) return "everyone";
  return CORE_TYPE_HUBS.has(slug) && !SISTER_RANKED_LINES.has(lineId) && (slug === "booster-box" || items >= CORE_LIST_MIN) ? "everyone" : "not-google";
}

/** Who a game's own page asks to list it: a game with its own site of ours is held back from Google (google-core.ts, 2026-12-27). */
export const gameListing = (lineId: string): Listing => (GOOGLE_CORE_ONLY && SISTER_RANKED_LINES.has(lineId) ? "not-google" : "everyone");

/** A type hub is in Google and in the sitemap only with GAME_TYPE_MIN products, off NOINDEX_TYPE_HUB_LINES, and not held back above. */
export const typeHubIndexable = (lineId: string, items: number, slug = ""): boolean => typeHubListing(lineId, items, slug) === "everyone";
export interface GameTypeHub { slug: string; label: string; type: string; items: Product[] }

const typeMemo = new Map<string, GameTypeHub[]>();
export function gameTypeHubs(line: GameLine): GameTypeHub[] {
  const hit = typeMemo.get(line.id);
  if (hit) return hit;
  const ids = new Set(sets().filter((s) => s.line === line.id).map((s) => s.id));
  const sealed = products().filter((p) => p.kind === "sealed" && ids.has(p.setId));
  const hubs = SEALED_ORDER.filter((t) => t !== "Other" && t !== "Insert")
    .map((t) => ({ slug: slugify(t), label: SEALED_PLURAL[t] ?? t, type: t, items: byValue(sealed.filter((p) => p.sealedType === t)) }))
    .filter((h) => h.items.length);
  typeMemo.set(line.id, hubs);
  return hubs;
}
export const gameTypeHub = (line: GameLine, slug: string) => gameTypeHubs(line).find((h) => h.slug === slug) ?? null;
