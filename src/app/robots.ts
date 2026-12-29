import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Bulk crawlers that neither send visitors nor feed a search or answer engine:
// each page they fetch is a render and an ISR write we pay for (Rift Compare's
// list, DECISIONS.md "Vercel cost"). AhrefsBot and SemrushBot stay allowed (the
// owner's SEO tools), as do Google, Bing and the AI answer engines.
const BLOCKED_BOTS = [
  "MJ12bot", "DotBot", "DataForSeoBot", "BLEXBot", "Barkrowler", "serpstatbot", "SeekportBot", "ImagesiftBot", "Timpibot",
];

// No sitemap URL carries a query string and every page canonicalises to its
// clean URL, so a crawler walking ?q= / ?sort= / ?utm_ variants only buys
// requests. The longest matching rule wins, so each Allow beats "/*?": Next's
// assets (?dpl=; Google needs them to render), share images and icons.
// A shared link (?utm_source=share, lib/share.ts) is allowed too, so X's and
// Reddit's preview fetchers, which obey robots.txt, can draw its card; the page
// canonicalises to its clean URL.
const QUERY_ALLOWS = ["/_next/", "/*opengraph-image", "/*twitter-image", "/icon", "/apple-icon", "/*utm_source=share", "/l/", "/*utm_source=wrap"];

// "The cards worth pulling" on product and set pages (ChaseCards, here and on SWUCompare) is asked by the browser. Google draws a
// page with only what robots.txt lets it fetch, so with this route blocked it never saw the list (crawl audit, 2026-12-22). The
// answer is noindex and kept a day by the CDN. Rendering crawlers only: the long-tail bots' rule does not get it.
export const CHASE_CARDS = "/singles/api/open/group/";

// META AI IS ALLOWED (owner, 2026-12-13: "we need to get visitors from gemini, claude, muse, grok, etc. as well"). Meta's crawler
// (meta-externalagent) feeds Meta AI and its Muse agent, which already send us visitors (l.meta.ai in Vercel's referrers) while
// it was blocked here for cost since 2026-10. It is a heavy crawler, so where a site has a long tail of card pages it keeps
// off those (each fetch there is a billed render) and reads everything a buyer acts on: sealed, product, set and guide pages.
// meta-externalfetcher (a page fetched because a person asked Meta AI) is not named, so it reads every page under "*".
export const META_BOTS = ["meta-externalagent", "Meta-ExternalAgent"];

// The same long-tail rule for the two heaviest crawlers of the singles (Vercel cost pass, 21 Dec 2026): in 24 hours ExaSearchBot
// made 75k of tcgprices.app's ~234k requests and meta-webindexer 18k in 12 hours (745 MB), almost all on
// /singles/<game>/<set>/<card>, whose renders were most of this project's CPU (74k of 88k function calls in 12 h). Both keep every
// sealed, product, set and guide page, so they can still answer with our prices; only the card tail is off. The owner's rule for
// Meta (2026-12-18): "Allow it, card pages excluded".
//
// CHINA'S READERS (2026-12-29; owner: "expand it to China"): Bytespider feeds Doubao, China's most used assistant, and PetalBot feeds
// Huawei's Petal search. Both were shut out for cost while nobody there was a reader of ours; Baidu now sends about as many people as
// Bing. They read what a buyer acts on under the same rule, so the billed card tail stays off. Shut one out again if its requests pass
// 20,000 a day (TCGEmpire's ai-reads job and the firewall page count them).
export const ASIA_BOTS = ["Bytespider", "PetalBot"];
export const LONG_TAIL_BOTS = [...META_BOTS, "meta-webindexer", "ExaSearchBot", ...ASIA_BOTS];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: ["/", ...QUERY_ALLOWS, CHASE_CARDS], disallow: ["/api/", "/go", "/*?", "/singles/api/", "/singles/out/", "/singles/search"] },
      { userAgent: LONG_TAIL_BOTS, allow: ["/", ...QUERY_ALLOWS], disallow: ["/api/", "/go", "/*?", "/singles/api/", "/singles/out/", "/singles/search", "/singles/"] },
      { userAgent: BLOCKED_BOTS, disallow: "/" },
    ],
    // The singles (tcgprices.app/singles, owner 2026-12-01) keep their own sitemap index, served here since 2026-12-08.
    // The Japanese, Korean and Chinese pages have theirs too (2026-12-29): not in /sitemap.xml, which is Google's short list.
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/sitemap-index.xml`, `${SITE_URL}/singles/sitemap.xml`, `${SITE_URL}/sitemap-asia.xml`],
    host: SITE_URL,
  };
}
