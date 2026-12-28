import { NextResponse } from "next/server";
import { cheaperList } from "@/lib/cheaper-list";
import { MARKETS, type Market } from "@/lib/site-types";

// GET /api/cheaper?m=<market>: { finds }: real eBay and TCGplayer listings clearly under the cheapest shop (lib/cheaper-find.ts), for the
// "Suggested for you" panel. The same answer for everybody, kept by the CDN six hours; the browser drops a listing read more than 36
// hours ago.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const asked = (new URL(req.url).searchParams.get("m") ?? "US").toUpperCase();
  const market: Market = (MARKETS as string[]).includes(asked) ? (asked as Market) : "US";
  return NextResponse.json({ finds: cheaperList(market) }, { headers: { "X-Robots-Tag": "noindex", "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=3600" } });
}
