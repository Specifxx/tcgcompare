// THE LEADERBOARD (owner, 2026-12-29: "Let's have a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to
// see if it actually earns money"). Test lb1 (lib/xp.ts): one wide ad bar at the top of the shopping pages, for eBay or for TCGplayer,
// against none. What each shows and where it may be; components/Leaderboard.tsx draws it. Pure, safe in the browser.

/** The pages people compare and shop on. Never the home page (it has its own ads), a guide, a tool, Premium, an account or a form. */
const SHOPPING = /^\/(?:card|sealed|sets|games|preorders|restocks|drops|movers|hot-100|stores)(?:\/|$)/;
export const leaderboardOn = (path: string): boolean => SHOPPING.test(path);

/** Products in the bar; a phone shows the first. */
export const LB_TILES = 3;
/** eBay's price is shown for this long after the import read it. */
const FRESH_MS = 26 * 3600_000;

/** What /api/takeover is asked for this page: its product, its set or its game first, then what is popular. */
export function leaderboardQuery(path: string, market: string): string {
  const [, kind, slug] = path.split("/");
  const q = new URLSearchParams({ m: market, g: "1" });
  if (slug && kind === "card") q.set("p", slug);
  if (slug && (kind === "sets" || kind === "preorders")) q.set("s", slug);
  if (slug && kind === "games") q.set("l", slug);
  return `/api/takeover?${q}`;
}

export interface LbSource {
  from: "page" | "viewed" | "set" | "game" | "hot";
  href: string;
  image: string;
  name: string;
  cents: number;
  currency: string;
  at?: string;
}

/** The bar's products: never the one the page is about (its own prices are right below), never an eBay price past its time. */
export function leaderboardTiles<T extends LbSource>(shop: "tcg" | "ebay", list: readonly T[], market: string, now: number): T[] {
  const ok = list.filter((t) => t.from !== "page" && t.image);
  if (shop === "tcg") return ok.slice(0, LB_TILES);
  // A US listing charges US$ and may not post abroad, so another market's own eBay is searched instead (Leaderboard.tsx).
  return ok.filter((t) => (market === "US" || t.currency !== "USD") && !!t.at && now - Date.parse(t.at) < FRESH_MS).slice(0, LB_TILES);
}
