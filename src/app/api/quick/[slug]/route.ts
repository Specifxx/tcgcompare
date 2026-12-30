// The quick view's prices for one card or sealed product (components/QuickView.tsx):
// the offers the card page's table draws and the day's exchange rates. A sealed product's Amazon row carries the card
// page's own tagged link (owner, 2026-11-06: a visitor-opened view of this one product is the Associates policy's
// "pop-up windows in conjunction with your Site promoting Products closely associated with the materials on your
// Site"), but never Amazon's price: that stays on the card page (24-hour licence). A function response kept by Vercel's CDN for six hours,
// like the pages (DECISIONS.md "Vercel cost"); the data only changes with a release.
import { NextResponse } from "next/server";
import { historyOf, meta, priceOf, productBySlug, setById, storeLowsOf, historyThrough } from "@/lib/data";
import { windowPoints } from "@/lib/history-access";
import { freeLows, recordedByMarket } from "@/lib/history-chart";
import { imageAt } from "@/lib/image";
import { shortName } from "@/lib/names";
import { adSearch, quickAds } from "@/lib/card-ads";
import { amazonSearchUrls } from "@/lib/affiliate";
import { ebayQueryFor } from "@/lib/product-page";
import { ebayQueryOf } from "@/lib/lines";
import { amazonCarries, amazonCells } from "@/lib/amazon-live";
import { SITE } from "@/site.config";
import { singleQuick } from "@/lib/singles/quick";

/** The card page's Amazon links (the item's own page where the ASIN is known, else the tagged search), without a price. */
function amazonLinks(id: number, name: string): Record<string, string> | null {
  const cells = amazonCells(id, amazonSearchUrls(`${SITE.game} ${name}`));
  return cells ? Object.fromEntries(Object.entries(cells).flatMap(([m, c]) => (c ? [[m, c.url]] : []))) : null;
}

import { shippedOffers } from "@/lib/store-shipping";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  // A single card's quick view (lib/singles/quick.ts; owner, 2026-12-07: "everything uses tcgprices.app quickview").
  if (params.slug.startsWith("s~")) {
    const d = await singleQuick(params.slug);
    return NextResponse.json(d ?? { error: "not found" }, { status: d ? 200 : 404, headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  }
  const p = productBySlug(params.slug);
  if (!p) return NextResponse.json({ error: "not found" }, { status: 404, headers: { "Cache-Control": "public, s-maxage=21600" } });
  return NextResponse.json(
    {
      id: p.id,
      // Store rows carry their measured shipping (lib/store-shipping.ts), as on the card page.
      ...shippedOffers(priceOf(p.id).offers),
      fx: meta()?.fx ?? { USD: 1 },
      // The price history chart at the top of the panel (2026-11-17): the card page's own series.
      // The free 7 days only: this answer is one copy for everybody (lib/history-access.ts). A member's browser asks /api/price-history.
      history: windowPoints(historyOf(p), historyThrough()),
      // The chart's local line (cheapest store price per market) and its right edge (2026-11-19).
      lows: freeLows(storeLowsOf(p), historyThrough()),
      recorded: recordedByMarket(storeLowsOf(p), historyThrough()),
      through: historyThrough(),
      // The pinned eBay and TCGplayer link rows, as on the card page (owner, 2026-11-14).
      ebayQuery: ebayQueryFor(shortName(p.name), ebayQueryOf(setById(p.setId))),
      tcgUrl: p.tcgUrl || null,
      amazon: p.kind === "sealed" && amazonCarries(p) ? amazonLinks(p.id, shortName(p.name)) : null,
      // As the tile sends them (ProductTile.tsx), for a quick view opened from a plain link.
      name: shortName(p.name),
      sub: [setById(p.setId)?.name, p.number].filter(Boolean).join(" · "),
      img: p.image ? imageAt(p.image, "400w") : null,
      // The eBay row and the TCGplayer list at the top of the panel (owner, 2026-12-28): this product's own listings are in `offers`; these are its set's.
      ads: quickAds(p),
      adSearch: adSearch(setById(p.setId)?.name, setById(p.setId)),
    },
    { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } },
  );
}
