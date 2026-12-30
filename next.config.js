// TCG Singles DB's own Vercel project was paused on 2026-12-08 (owner: "kill tcgsinglesdb entirely ... give the domain to
// tcgprices"; DECISIONS.md "TCG Singles DB shut down"). Its last parts (the scanner, the sell desk, the open card API, the
// TCGplayer redirect, the singles sitemaps) are this app's own routes under src/app/singles, and the tcgsinglesdb.com domain is
// attached to THIS project: every old URL there 301s to the same path under tcgprices.app/singles, except the open card API,
// which still answers there (the collection app's older copies fetch it cross-origin, and a fetch fails on a redirect).
const OLD_SINGLES_HOST = [{ type: "host", value: "(?:www\\.)?tcgsinglesdb\\.com" }];
/** Small pages of the old singles app that have a twin on this site: a 301 to it. */
const SINGLES_RETIRED = [
  ["/singles/about", "/about"],
  ["/singles/privacy", "/privacy"],
  ["/singles/terms", "/terms"],
  ["/singles/llms.txt", "/llms.txt"],
  ["/singles/robots.txt", "/robots.txt"],
  ["/singles/icon.svg", "/icon.svg"],
  ["/singles/logo.svg", "/icon.svg"],
  ["/singles/apple-icon.png", "/apple-icon.png"],
];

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
// A single card's page is the long tail: 68K renders in 12 hours on 22 Dec (Vercel Observability, owner's cost cap), most of them a
// crawler's first or daily visit to a card nobody else opens. Its price is the day's TCGplayer market price, so three days is the
// longest a copy can show an older one (owner, 2026-12-22: Vercel spend over the US$6 cap).
const CDN_SINGLES_CARD = "public, s-maxage=259200, stale-while-revalidate=86400";
const CDN_PAGES = ["/premium/:tool", "/singles", "/singles/scan", "/singles/sell", "/singles/sell/list", "/singles/sitemap.xml", "/singles/sitemaps/:file", "/singles/:game", "/singles/:game/:set", "/card/:slug", "/sets/:slug", "/sealed/:type", "/games/:slug", "/games/:slug/:type", "/preorders/:slug", "/stores/:key", "/drops/:id", "/data/reports/:id", "/tools/is-this-a-good-price/:slug", "/:lang(ja|zh|ko)", "/:lang(ja|zh|ko)/games/:slug", "/:lang(ja|zh|ko)/card/:slug", "/sitemap-asia.xml"];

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
    // The TCGplayer redirect reads no card data; without this it carried 110 MB of it on every cold start.
    outputFileTracingExcludes: { "/singles/out/**": ["./singles-data/**/*"] },
    outputFileTracingIncludes: {
      // data/amazon: ASINs from the daily refresh; data/amazon-live: the prices this build fetched (lib/amazon-live.ts).
      // The singles pages and the quick view read singles-data (scripts/fetch-singles.sh); no other function carries it. It sits outside data/ on purpose: every route that reads data/ traces the whole folder, and 100 MB of cards in sixty functions is waste.
      "/singles/**": ["./singles-data/**/*"],
      "/*/quick/**": ["./singles-data/**/*", "./data/shipping/borrowed.json"], // the quick view route; the key avoids a quoted api path (tests/vercel-cost.test.ts)
      // The stores' measured shipping (lib/store-shipping.ts), only where a price table draws it (Best Basket's route already traces it).
      "/card/**": ["./data/shipping/borrowed.json"],
      "/tools/is-this-a-good-price/**": ["./data/shipping/borrowed.json"],
      // What the Hot 100's link picture opens while it is drawn (lib/og/list-card.tsx). The build does not find a file that shared code
      // opens, and a picture without its typeface answers with an error (DECISIONS.md, 2026-12-23; tests/picture-files.test.ts).
      "/**/opengraph-image": ["./src/lib/og/fonts/*.woff", "./public/icon.svg"],
      "/**": ["./data/public/**/*", "./data/history/**/*", "./data/store-lows/**/*", "./data/open/index.json", "./data/spread/*.json", "./data/amazon/*.json", "./data/launch/*.json", "./data/amazon-live/*.json", "./data/redirects/*.json"],
    },
  },
  async redirects() {
    return [
      // The Vercel project aliases tcgcompare.vercel.app and tcgprices-sand.vercel.app (the real one, AEO audit 18 Dec) 308 to https://tcgprices.app (2026-12-14, AEO research: Google listed mtgcompare.vercel.app beside
      // mtgcompare.app). Only the project's own alias: deployment URLs keep serving for the deploy probes, and /api/* is left
      // alone so a webhook or eBay POST is never sent through a redirect.
      { source: "/", has: [{ type: "host", value: "(?:tcgcompare|tcgprices-sand)\\.vercel\\.app" }], destination: "https://tcgprices.app/", permanent: true },
      { source: "/:path((?!api/).+)", has: [{ type: "host", value: "(?:tcgcompare|tcgprices-sand)\\.vercel\\.app" }], destination: "https://tcgprices.app/:path", permanent: true },
      { source: "/deals", destination: "/tools/deal-finder", permanent: true },
      ...RETIRED.map((r) => ({ ...r, statusCode: 301 })),
      // The old singles host (above): its home, its /singles paths and every other path but the open card API.
      { source: "/", has: OLD_SINGLES_HOST, destination: "https://tcgprices.app/singles", statusCode: 301 },
      { source: "/singles/:path*", has: OLD_SINGLES_HOST, destination: "https://tcgprices.app/singles/:path*", statusCode: 301 },
      { source: "/:path((?!singles(?:/|$)|api/open(?:/|$)).*)", has: OLD_SINGLES_HOST, destination: "https://tcgprices.app/singles/:path", statusCode: 301 },
      ...SINGLES_RETIRED.map(([source, destination]) => ({ source, destination, statusCode: 301 })),
      // Old TCGplayer links of the retired singles app (owner's Vercel check, 9 Dec: 26K hits in 12 hours, crawlers that ignore
      // robots.txt following cached pages; no page of ours links here since 8 Dec). A product link is answered by Vercel's router
      // with no function: straight to TCGplayer's own page, untagged, so a bot never counts as our Impact click. A person still
      // lands on the product. Any other link still goes through the route.
      {
        source: "/singles/out/tcgplayer",
        has: [{ type: "query", key: "u", value: "https://(?:www\\.)?tcgplayer\\.com/product/(?<tcgid>\\d+)(?:[/?#].*)?" }],
        destination: "https://www.tcgplayer.com/product/:tcgid",
        permanent: false,
      },
    ];
  },
  // The shared account and alert service, on THIS site's own address (owner, 2026-11-19: sign-in never sends a visitor to another
  // site). Vercel proxies these three paths to the service; the browser's address bar never leaves this site. Only these paths.
  async rewrites() {
    // The open card API at its old address, tcgsinglesdb.com/api/open/..., served by this app's /singles/api/open routes.
    const beforeFiles = [{ source: `/api/open/:path*`, has: OLD_SINGLES_HOST, destination: "/singles/api/open/:path*" }];
    const afterFiles = [
      { source: "/account-service/alerts/:path(confirm|manage|unsubscribe)", destination: "https://riftcompare.com/api/sister-alerts/:path" },
      { source: "/account-service/oauth/:provider(google|discord)", destination: "https://riftcompare.com/api/sister-premium/oauth/:provider" },
      { source: "/account-service/oauth/:provider(google|discord)/callback", destination: "https://riftcompare.com/api/auth/oauth/:provider/callback" },
    ];
    return { beforeFiles, afterFiles, fallback: [] };
  },
  async headers() {
    return [
      ...CDN_PAGES.map((source) => ({ source, headers: [{ key: "Vercel-CDN-Cache-Control", value: CDN_CACHE }] })),
      { source: "/singles/:game/:set/:card", headers: [{ key: "Vercel-CDN-Cache-Control", value: CDN_SINGLES_CARD }] },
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
