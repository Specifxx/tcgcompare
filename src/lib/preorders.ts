import { GOOGLE_CORE_ONLY } from "./google-core";
import type { Listing } from "./robots-meta";
import { SITE } from "@/site.config";
import type { SetInfo } from "./site-types";
import { seoSet } from "./game-seo";
import { SISTER_RANKED_LINES } from "./indexing";

// One pre-order landing page per release (/preorders/<set slug>), the way Rift
// Compare's /radiance-preorders became its most visited page: a release-specific
// title ("<game> <set> Pre-Order Prices"), the set's sealed products with every
// store's price, its facts, and an FAQ. /preorders is the hub that lists them.
//
// SELF-RETIRING. A set has a page while it is upcoming and for RELEASED_WINDOW_DAYS
// after release (then titled "<set> Booster Box Prices": release week is when the
// most people search for a box). After that the URL redirects to the set page,
// so no stale page lingers in Google competing with the card list.

export const RELEASED_WINDOW_DAYS = 45;
const DAY = 86_400_000;

/** Today as YYYY-MM-DD (UTC). */
export const todayIso = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);

/** Still a pre-order: flagged upcoming by TCGplayer, or a release date after today. */
export function isPreorder(s: Pick<SetInfo, "upcoming" | "releasedOn">, today = todayIso()): boolean {
  return s.upcoming || (!!s.releasedOn && s.releasedOn > today);
}

/** Inside the page's life: upcoming, or released within RELEASED_WINDOW_DAYS. */
export function inPreorderWindow(s: Pick<SetInfo, "upcoming" | "releasedOn">, today = todayIso()): boolean {
  if (isPreorder(s, today)) return true;
  if (!s.releasedOn) return false;
  const age = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${s.releasedOn}T00:00:00Z`)) / DAY;
  return age >= 0 && age <= RELEASED_WINDOW_DAYS;
}

/**
 * The sets that get a page, upcoming first (soonest release first), then the
 * recently released ones (newest first). `sealed` counts a set's sealed
 * products and booster boxes: a set with nothing sealed (a promo group, a
 * placeholder TCGplayer group) has nothing to compare, and a released set needs
 * a booster box, since its page is then "<set> Booster Box Prices" (a starter
 * deck release is just its product page).
 *
 * `curated` (2026-11-02): an UPCOMING set the site has written pre-order copy
 * for (src/content/preorders.ts) gets its page before any store lists it, so
 * an announced main set ("GD07 pre-order") has a landing from the day it is
 * announced; the page says no store lists it yet. Promo groups and
 * placeholders have no copy, so they still need a sealed product.
 */
export function preorderSets(all: SetInfo[], sealed: (s: SetInfo) => { products: number; boxes: number }, today = todayIso(), curated: (s: SetInfo) => boolean = () => false): SetInfo[] {
  const live = all.filter((s) => {
    if (!inPreorderWindow(s, today)) return false;
    if (isPreorder(s, today) && curated(s)) return true;
    const n = sealed(s);
    return n.products > 0 && (isPreorder(s, today) || n.boxes > 0);
  });
  const up = live.filter((s) => isPreorder(s, today)).sort((a, b) => (a.releasedOn ?? "9999").localeCompare(b.releasedOn ?? "9999"));
  const out = live.filter((s) => !isPreorder(s, today)).sort((a, b) => (b.releasedOn ?? "").localeCompare(a.releasedOn ?? ""));
  return [...up, ...out];
}

export const preorderPath = (s: Pick<SetInfo, "slug">) => `/preorders/${s.slug}`;

/** A released set's pre-order page, once its own set page is indexed, repeats it (same products, same prices, the same
 *  "<set> Booster Box Prices" title): it stays live for visitors and links, but noindex and out of the sitemap, so one URL
 *  per set competes in Google (SEO audit 2026-12-21). Upcoming releases keep their pre-order page in the index. */
export const preorderDuplicatesSet = (s: SetInfo, setIndexed: (id: number) => boolean, today?: string): boolean => !isPreorder(s, today) && setIndexed(s.id);

/** Held back from Google alone: a sister site's game, and since 2026-12-27 a set that is already out (google-core.ts). */
const heldFromGoogle = (s: SetInfo, today?: string): boolean => !!(s.line && SISTER_RANKED_LINES.has(s.line)) || (GOOGLE_CORE_ONLY && !isPreorder(s, today));

/** Whether a pre-order page asks to be indexed: not when a sister site owns its game in Google (SISTER_RANKED_LINES, the rule
 *  the product and set pages already follow, DECISIONS.md 2026-11-18), and not when it repeats an indexed set page. */
/** Who may list a pre-order page: a sister site's game is held back from Google only (robots-meta.ts); a released set's page
 *  that repeats its indexed set page has nothing of its own, so nobody. */
export const preorderListing = (s: SetInfo, setIndexed: (id: number) => boolean, today?: string): Listing =>
  preorderDuplicatesSet(s, setIndexed, today) ? "nobody" : heldFromGoogle(s, today) ? "not-google" : "everyone";
export const preorderIndexable = (s: SetInfo, setIndexed: (id: number) => boolean, today?: string): boolean =>
  !heldFromGoogle(s, today) && !preorderDuplicatesSet(s, setIndexed, today);

/** The set's name with its game in front unless it already says it: "Shadowverse Evolve BP03: Eternal Ascent", never the
 *  site's generic "TCG BP03: ..." (SEO audit 2026-12-21). `short` drops a leading set code ("Shadowverse Evolve Eternal
 *  Ascent") so a long name still fits 60 characters with its game. A bare name (no set row) keeps the site's own word. */
function named(set: string | Pick<SetInfo, "name" | "code" | "line">): { full: string; short: string } {
  if (typeof set !== "string" && set.line) {
    const { game, name } = seoSet(set);
    return game ? { full: `${game} ${set.name}`, short: `${game} ${name}` } : { full: set.name, short: name };
  }
  const setName = typeof set === "string" ? set : set.name;
  const g = SITE.gameShort;
  const n = setName.toLowerCase().includes(g.toLowerCase()) ? setName : `${g} ${setName}`;
  return { full: n, short: n };
}

/** Title ladder for seo-title.ts fitTitle: "booster box" and "pre-order" are the words people search before a release. */
export function preorderTitleCandidates(set: string | Pick<SetInfo, "name" | "code" | "line">, pre: boolean): string[] {
  const { full: n, short } = named(set);
  const setName = typeof set === "string" ? set : set.name;
  const ladder = pre
    ? [`${n} Pre-Order Prices: Booster Box Compared`, `${n} Booster Box Pre-Order Prices`, `${short} Booster Box Pre-Order Prices`, `${n} Pre-Order Prices`, `${short} Pre-Order Prices`, `${setName} Booster Box Pre-Order Prices`, `${setName} Pre-Order Prices`, `${setName} Pre-Orders`]
    : [`${n} Booster Box Prices: Every Store Compared`, `${n} Booster Box Prices`, `${short} Booster Box Prices`, `${setName} Booster Box Prices`, `${setName} Prices`];
  return [...new Set(ladder)];
}

/** "13 November 2026" from an ISO date. */
export function longDate(iso: string | null): string {
  if (!iso) return "to be announced";
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Whole days from today until the release (0 on release day), or null once out or undated. */
export function daysUntil(iso: string | null, today = todayIso()): number | null {
  if (!iso || iso < today) return null;
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY);
}
