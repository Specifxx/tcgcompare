import { NextResponse } from "next/server";
import { cardAds } from "@/lib/card-ads";
import { goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { ebayTilesFor } from "@/lib/inline-ads";
import { MARKETS, type Market } from "@/lib/site-types";

// The eBay arm of the pop-up advertiser test (lib/popup-ab.ts): up to four live eBay listings with a photo for a market, from the
// import's own results (the same cardAds tiles the dock and the inline block use: no new eBay call). Ready-made /go links tagged
// from=ebay_popup, so the EPN custom id and the buy_click say which arm earned. A plain function on Vercel caches only through its
// CDN header: six hours at the edge, one answer per market. Fetched only by visitors in the eBay arm.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const asked = new URL(req.url).searchParams.get("m") ?? "US";
  const market: Market = (MARKETS as string[]).includes(asked) ? (asked as Market) : "US";
  const { tiles, market: ebayMarket } = ebayTilesFor(cardAds({ limit: 10 }), market);
  const out = tiles
    .filter((t) => t.image)
    .slice(0, 4)
    .map((t) => ({
      key: String(t.id),
      href: goHref({ url: t.url, source: "ebay", market: ebayMarket }, t.id, "ebay_popup"),
      image: t.image as string,
      name: t.name,
      price: money(t.cents, t.currency),
      cents: t.cents,
    }));
  return NextResponse.json({ tiles: out }, { headers: { "X-Robots-Tag": "noindex", "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
}
