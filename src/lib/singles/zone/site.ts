// The few site values the moved singles tools read (they were Specifxx/tcgsinglesdb's src/site.config.ts until 2026-12-08,
// when the owner shut that project down and its last parts moved here: the scanner, the sell desk, the open card API, the
// TCGplayer redirect and the singles sitemaps). Games come from lib/singles/games.ts, the same list the singles pages use.
export { gameBySlug, LIVE_GAMES, type Game } from "../games";
export const SITE = {
  name: "TCG Prices",
  /** The singles pages' public root: every sitemap and canonical URL under it. */
  url: "https://tcgprices.app/singles",
  /** Rift Compare reads the scanner's photo (one model call; it holds the key, the caps and the counters). */
  scanReadUrl: "https://riftcompare.com/api/scan/read",
};
