import { NextResponse } from "next/server";
import { takeoverPool } from "@/lib/card-ads";
import { goHref } from "@/lib/affiliate";
import { MARKETS, type Market } from "@/lib/site-types";

// The takeover test's tiles (lib/takeover.ts, owner 2026-12-12): eBay and TCGplayer lists tailored to one product and one set, from
// the import's own results (no eBay call). A plain function on Vercel caches only through its CDN header: six hours at the edge per
// URL (market + product + set), so a popular page costs one render per six hours. Fetched only while the test runs.
export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const asked = (q.get("m") ?? "US").toUpperCase();
  const market: Market = (MARKETS as string[]).includes(asked) ? (asked as Market) : "US";
  const p = q.get("p");
  const s = q.get("s");
  const l = q.get("l");
  const pool = takeoverPool(market, (o, id, from) => goHref(o, id, from), {
    product: p && SLUG.test(p) ? p : null,
    viewed: q.get("v") === "1",
    set: s && SLUG.test(s) ? s : null,
    // The leaderboard (lib/leaderboard.ts) asks for the page's own game before the rest of the site.
    game: q.get("g") === "1",
    line: l && SLUG.test(l) ? l : null,
  });
  return NextResponse.json(pool, { headers: { "X-Robots-Tag": "noindex", "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
}
