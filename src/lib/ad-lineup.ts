// Which sealed products the site's ads lead with (owner, 2026-12-31: "Cases first as well. Big ticket items. One case purchase can reach out
// entire day target"; "improve tcgprices ads strategy pls with the popular games and Gundam which sold a lot"). Pure, for the tests; which
// games, and in what order, is lib/ad-games.ts, the products and prices come from lib/card-ads.ts.
//
//   • Cases before boxes, and booster box or trainer box cases before every other kind of case.
//   • The whole site's line-up: each advertised game in turn, three games with a case, the fourth with a box, and so on, then the other way
//     round; a game with no case of US$600 or more takes its turn with a box. The four tiles a phone shows are three cases and a box from four games, and one hot set can no longer fill every ad (on
//     31 Dec the first 29 tiles came from three sets of one game).
//   • One game's line-up: two cases, two boxes, two cases…, a different set each time, the most popular set first.
//   • A case of US$600 or more before a cheaper one (owner, the same day: "a big push for big ticket items worth $600+ like cases").
//   • A case over AD_CASE_MAX waits until the others are shown: few people spend that on a link.
import { isBig } from "./big-ticket";
import { rankSets, sealedTier } from "./sealed-rank";

export interface AdItem {
  /** The game, a SITE.lines id. */
  line: string;
  set: string;
  name: string;
  /** Page views and weighted buy clicks (lib/home-rank.ts). */
  pop: number;
  /** The set's demand on our single-game sites, in the same unit (lib/ad-games.ts OWN_CLICK). Counted once a set. */
  setPop?: number;
  cents: number;
}

/** US$4,000: the same ceiling as the sister card sites' ads. */
export const AD_CASE_MAX = 400_000;

const MAIN_CASE = /\b(?:booster (?:box|display)|elite trainer box)(?: master)? case\b/i;
const MAIN_BOX = /\b(?:booster box|booster display)\b/i;
/** A case or a booster box, and whether it is the kind people know by name. A single pack's or a tin's counter display is neither. */
export function adKind(name: string): { tier: "case" | "box"; main: boolean } | null {
  const t = sealedTier(name);
  if (t === 0) return { tier: "case", main: MAIN_CASE.test(name) };
  return t === 1 && MAIN_BOX.test(name) ? { tier: "box", main: true } : null;
}

/** One game's cases or boxes, best first: a different set each, then what is left. */
function queue<T>(items: readonly T[], get: (t: T) => AdItem, tier: "case" | "box"): T[] {
  const rows = items.map((t, i) => ({ t, i, a: get(t), k: adKind(get(t).name) }));
  const pos = new Map(rankSets([
    ...rows.map((x) => ({ set: x.a.set, type: x.a.name, pop: x.a.pop, live: true })),
    ...[...new Map(rows.map((x) => [x.a.set, x.a])).values()].map((a) => ({ set: a.set, type: a.name, pop: a.setPop ?? 0, live: true })),
  ]).map((s, i) => [s, i]));
  const mine = rows
    .filter((x) => x.k?.tier === tier)
    .map((x) => ({ ...x, lead: x.k!.main && x.a.cents <= AD_CASE_MAX && (tier === "box" || isBig(x.a.cents)) }))
    .sort((a, b) => pos.get(a.a.set)! - pos.get(b.a.set)! || b.a.pop - a.a.pop || a.i - b.i);
  const seen = new Set<string>();
  const first = mine.filter((x) => x.lead && !seen.has(x.a.set) && seen.add(x.a.set));
  const rest = mine.filter((x) => !first.includes(x));
  // The same kinds again from sets already shown, then other big cases, then the cheaper ones, then the ones over the ceiling.
  const group = (x: (typeof mine)[number]) => (x.lead ? 0 : x.a.cents > AD_CASE_MAX ? 3 : isBig(x.a.cents) ? 1 : 2);
  return [...first, ...[0, 1, 2, 3].flatMap((g) => rest.filter((x) => group(x) === g))].map((x) => x.t);
}

/** The site-wide line-up: the games in the order given, a case or a box from each, then the other one. */
export function siteLineup<T>(items: readonly T[], get: (t: T) => AdItem, games: readonly string[], limit: number): T[] {
  const by = games.map((g) => {
    const mine = items.filter((t) => get(t).line === g);
    const cases = queue(mine, get, "case");
    return { case: cases, box: queue(mine, get, "box"), big: cases.length > 0 && isBig(get(cases[0]).cents) };
  });
  const out: T[] = [];
  for (let round = 0; out.length < limit && by.some((q) => q.case.length > round || q.box.length > round); round++) {
    for (const half of [0, 1]) {
      by.forEach((q, i) => {
        const tier = (q.big && i % 4 !== 3) === (half === 0) ? "case" : "box";
        if (q[tier].length > round && out.length < limit) out.push(q[tier][round]);
      });
    }
  }
  return out;
}

/** One game's line-up: two cases, two boxes, and so on, then its other sealed products as given. `firstSet` (a set's own page): that set's cases and
 *  boxes come first, and its packs only after the game's other cases and boxes. */
export function gameLineup<T>(items: readonly T[], get: (t: T) => AdItem, limit: number, firstSet?: string): T[] {
  const cases = queue(items, get, "case");
  const boxes = queue(items, get, "box");
  const out = new Set<T>();
  if (firstSet) for (const t of [...cases, ...boxes]) if (get(t).set === firstSet) out.add(t);
  const c = cases.filter((t) => !out.has(t));
  const b = boxes.filter((t) => !out.has(t));
  for (let i = 0; i < Math.max(c.length, b.length); i += 2) for (const t of [...c.slice(i, i + 2), ...b.slice(i, i + 2)]) out.add(t);
  for (const t of items) if (get(t).set === firstSet) out.add(t);
  for (const t of items) out.add(t);
  return [...out].slice(0, limit);
}
