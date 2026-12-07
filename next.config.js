/** Where the singles app runs (tests/singles-proxy.test.ts). */
const SINGLES_ORIGIN = "https://tcgsinglesdb.com";
/** The first path segments under /singles still served by the singles app (everything else is src/app/singles). */
const SINGLES_PROXIED = ["scan", "sell", "api", "out", "_next", "about", "privacy", "terms", "sitemaps", "sitemap\\.xml", "robots\\.txt", "llms\\.txt", "icon\\.svg", "apple-icon\\.png", "logo\\.svg", "indexnow-key\\.txt", "fonts"];

/** @type {import('next').NextConfig} */
// Cost notes (mirrors Rift Compare, DECISIONS.md "Cached pages refresh every 6
// to 24 hours"): public pages read committed JSON under data/, never the
// database, so the data files must ship with every server function.
// One CDN copy per catalogue URL (owner, 2026-11-04, the engine port; MTG Compare and OP Compare did the same on
// 2026-10-17, when ISR writes were the largest line of the bill): the card, kit, set, sealed, hub and pre-order pages are
// `dynamic = "force-dynamic"` and Vercel's CDN keeps each rendered copy for a day, serving it stale for another day while one
// render refreshes it. No ISR write, no data-cache entry per page, nothing prerendered at build. The header never covers
// /go (a redirect per click) or /api.
const CDN_CACHE = "public, s-maxage=86400, stale-while-revalidate=86400";
const CDN_PAGES = ["/singles", "/singles/:game", "/singles/:game/:set", "/singles/:game/:set/:card", "/card/:slug", "/sets/:slug", "/sealed/:type", "/games/:slug", "/games/:slug/:type", "/preorders/:slug", "/stores/:key", "/drops/:id"];

// Sealed only (owner, 2026-11-06): the card hubs and card tools are gone; each old URL is a 301 to the nearest sealed
// page, so links and search results keep working. A single card's own URL (/card/<slug>) is redirected by its page
// (lib/card-redirects.ts), because the same route still serves every sealed product.
const RETIRED = [];

module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Card art is served straight from TCGplayer's CDN at the size we ask for;
    // Vercel image optimisation is billed per source image, so it stays off.
    unoptimized: true,
  },
  experimental: {
    outputFileTracingIncludes: {
      // data/amazon: ASINs from the daily refresh; data/amazon-live: the prices this build fetched (lib/amazon-live.ts).
      // The singles pages and the quick view read singles-data (scripts/fetch-singles.sh); no other function carries it. It sits outside data/ on purpose: every route that reads data/ traces the whole folder, and 100 MB of cards in sixty functions is waste.
      "/singles/**": ["./singles-data/**/*"],
      "/*/quick/**": ["./singles-data/**/*"], // the quick view route; the key avoids a quoted api path (tests/vercel-cost.test.ts)
      "/**": ["./data/public/**/*", "./data/history/**/*", "./data/store-lows/**/*", "./data/open/index.json", "./data/spread/*.json", "./data/amazon/*.json", "./data/amazon-live/*.json", "./data/redirects/*.json"],
    },
  },
  async redirects() {
    return [{ source: "/deals", destination: "/tools/deal-finder", permanent: true }, ...RETIRED.map((r) => ({ ...r, statusCode: 301 }))];
  },
  // The shared account and alert service, on THIS site's own address (owner, 2026-11-19: sign-in never sends a visitor to another
  // site). Vercel proxies these three paths to the service; the browser's address bar never leaves this site. Only these paths.
  async rewrites() {
    return [
      // Single cards (owner, 2026-12-01: "we pretty much want the entire TCG Singles DB site to get put onto tcgprices.app";
      // DECISIONS.md "Singles move onto tcgprices.app"). The singles app (Specifxx/tcgsinglesdb) answers under its basePath
      // /singles; Vercel proxies every /singles path to it, pages, assets and its API alike, so the address bar stays here. Its
      // own data, import and cache stay in that repository: nothing of it is bundled into this site's functions.
      // Since 2026-12-07 (owner: singles "all in tcgprices.app using its own design") the singles home, search, game, set and card
      // pages are THIS app's (src/app/singles, data copied at build by scripts/fetch-singles.sh); only the parts not yet moved
      // (the scanner, the sell desk, the open card API, the paid-link redirect, the singles sitemaps, and their assets) are proxied.
      { source: `/singles/:part(${SINGLES_PROXIED.join("|")})`, destination: `${SINGLES_ORIGIN}/singles/:part` },
      { source: `/singles/:part(${SINGLES_PROXIED.join("|")})/:path*`, destination: `${SINGLES_ORIGIN}/singles/:part/:path*` },
      { source: "/account-service/alerts/:path(confirm|manage|unsubscribe)", destination: "https://riftcompare.com/api/sister-alerts/:path" },
      { source: "/account-service/oauth/:provider(google|discord)", destination: "https://riftcompare.com/api/sister-premium/oauth/:provider" },
      { source: "/account-service/oauth/:provider(google|discord)/callback", destination: "https://riftcompare.com/api/auth/oauth/:provider/callback" },
    ];
  },
  async headers() {
    return [
      ...CDN_PAGES.map((source) => ({ source, headers: [{ key: "Vercel-CDN-Cache-Control", value: CDN_CACHE }] })),
      // /giveaway rolls to the next round and shows the winner by itself (owner, 2026-12-03): force-dynamic, held six hours by the CDN.
      { source: "/giveaway", headers: [{ key: "Vercel-CDN-Cache-Control", value: "public, s-maxage=21600, stale-while-revalidate=86400" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
