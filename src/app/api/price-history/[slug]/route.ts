import { NextResponse } from "next/server";
import { historyThrough, productBySlug, storeLowsOf } from "@/lib/data";
import { singleLows } from "@/lib/singles/quick";

// GET /api/price-history/<slug>: the full daily price history a Premium member's chart asks for (lib/history-access.ts; owner,
// 2026-12-30). The stores' own prices only (data/store-lows): TCGplayer's, eBay's and Amazon's terms do not let their data be sold.
// Public prices we already publish, so the copy is the CDN's and says nothing about who asked; the lock is on the page.
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400", "X-Robots-Tag": "noindex" };

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const { slug } = params;
  if (slug.startsWith("s~")) {
    const one = await singleLows(slug);
    return NextResponse.json(one ?? { error: "not found" }, { status: one ? 200 : 404, headers: HEADERS });
  }
  const p = productBySlug(slug);
  const lows = p && storeLowsOf(p);
  if (!lows) return NextResponse.json({ error: "not found" }, { status: 404, headers: HEADERS });
  return NextResponse.json({ through: historyThrough(), lows }, { headers: HEADERS });
}
