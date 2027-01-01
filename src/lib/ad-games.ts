// Which games the site-wide ads show, and in what order (owner, 2027-01-01: "we should be like running ads based on, where, demand is running and
// people are buying stuff"). It was a list written by hand (SITE.adGames); that list is now only the fallback. Pure, for the tests.
//
//   score = half the game's share of buy clicks on our own single-game sites + half its share of buy clicks here, each at the recent weekly
//           pace (the last 7 days counted as much as an average week of the last 28), times AD_PAYS.
//
// The single-game sites have about fifty times this site's clicks, so they see a game heat up first; our own clicks say what the people who see
// these ads buy. Six games take turns, as before, so no game fills the ads. Gundam never drops below third (owner, 31 Dec: "Gundam which sold a
// lot"): few click it, but it sells by the case, and the fourth turn shows a box. The daily import writes the clicks
// (scripts/ad-demand.ts -> data/ad-demand.json); a file older than MAX_AGE_DAYS, or too few clicks, gives the hand-written order back.

/** Buy clicks: [last 28 days, last 7 days]. */
export type Pace = [number, number];
export interface AdDemand {
  asOf?: string;
  /** Game (a SITE.lines id) -> our single-game site's buy clicks. */
  games?: Record<string, Pace>;
  /** Game -> our set id -> the same clicks, those that name one of our sets (setOfClick). */
  sets?: Record<string, Record<string, Pace>>;
}

export const AD_GAMES = 6;
export const MIN_CLICKS = 200;
export const MAX_AGE_DAYS = 10;
/** How likely a game's shoppers are to use the eBay and TCGplayer links these ads carry, against the others. One Piece shoppers mostly buy from
 *  the independent shops: a quarter as often on those links as the other big games in the last week of December 2026. Halved, not quartered: one week. */
export const AD_PAYS: Record<string, number> = { op: 0.5 };
/** A game the owner keeps in the ads -> the lowest place it may take (0 is first). */
export const AD_KEEP: Record<string, number> = { gun: 2 };

/** One click here weighs as much as this many on a single-game site, when a game's sets are put in order: these are the people who see the ads, but
 *  a game has a handful of clicks here a week, and one visitor's afternoon must not choose what every ad shows. */
export const OWN_CLICK = 5;

/** The set a single-game site's product key is about: our own product of that slug, else the longest set name it starts with, else (`codes`, for
 *  the sites whose keys carry them: "ogn-booster-box", "monkey-d-luffy-op18-118") the set's code. Only ever used to order ads, never for a price. */
export function setOfClick(key: string, o: { products: ReadonlyMap<string, number>; sets: readonly { id: number; name: string; code?: string | null }[]; codes: boolean }): number | null {
  const own = o.products.get(key);
  if (own != null) return own;
  let best: { id: number; n: number } | null = null;
  for (const s of o.sets) {
    const name = s.name.replace(/^[A-Z0-9-]{2,6}: /, "").toLowerCase().replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (name.length >= 5 && `${key}-`.startsWith(`${name}-`) && name.length > (best?.n ?? 0)) best = { id: s.id, n: name.length };
  }
  if (best) return best.id;
  if (!o.codes) return null;
  const parts = new Set(key.split("-"));
  return o.sets.find((s) => s.code && s.code.length >= 3 && parts.has(s.code.toLowerCase().replace("-", "")))?.id ?? null;
}

export const pace = ([d28, d7]: Pace): number => (d7 + d28 / 4) / 2;

const shares = (m: Record<string, Pace>): Record<string, number> => {
  const total = Object.values(m).reduce((n, p) => n + pace(p), 0);
  return Object.fromEntries(Object.entries(m).map(([g, p]) => [g, total > 0 ? pace(p) / total : 0]));
};

/** Recent enough, and enough of it, to decide anything. */
export const freshDemand = (n: AdDemand | null | undefined, now: number): boolean =>
  (now - Date.parse(n?.asOf ?? "")) / 86400_000 <= MAX_AGE_DAYS && Object.values(n?.games ?? {}).reduce((t, p) => t + p[0], 0) >= MIN_CLICKS;

export function adGameOrder(o: { network: AdDemand | null | undefined; own: Record<string, Pace>; fallback: readonly string[]; now: number }): string[] {
  const net = o.network?.games ?? {};
  if (!freshDemand(o.network, o.now)) return [...o.fallback];
  const known = Object.keys(net);
  const a = shares(net);
  const b = shares(Object.fromEntries(known.map((g) => [g, o.own[g] ?? [0, 0]])));
  const score = (g: string) => (a[g] + b[g]) * (AD_PAYS[g] ?? 1);
  const out = known.sort((x, y) => score(y) - score(x) || x.localeCompare(y));
  for (const [g, place] of Object.entries(AD_KEEP)) {
    const at = out.indexOf(g);
    if (at >= 0 && at <= place) continue;
    if (at >= 0) out.splice(at, 1);
    out.splice(place, 0, g);
  }
  return out.slice(0, AD_GAMES);
}
