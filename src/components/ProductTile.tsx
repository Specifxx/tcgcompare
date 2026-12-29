import { SITE } from "@/site.config";
import type { Product } from "@/lib/site-types";
import { imageAt } from "@/lib/image";
import { money } from "@/lib/format";
import { productsInSet, refCents, summaryOf, type Deal, releaseSetOf } from "@/lib/data";
import { caseFor } from "@/lib/case-link";
import { sealedTier } from "@/lib/sealed-rank";
import { caseLineOn } from "@/components/CaseLine";
import { TileFace, type TileView } from "@/components/TileFace";
import { shapeOf } from "@/components/list/TypeArt";
import { shortName } from "@/lib/names";
import { isPreorder } from "@/lib/preorders";

const STORE_NAME = new Map(SITE.stores.map((s) => [s.key as string, s.name]));

type TileProps = { p: Product; deal?: Deal; /** FilterGrid.tsx: what its bar sorts and filters by, and whether the tile starts folded away. */ lc?: string; folded?: boolean; /** The first row of a list page: its photo is on the first screen, so it loads at once (design pass 2026-12-16: lazy photos there waited for layout and slowed the largest paint). */ eager?: boolean };

/**
 * A product, as little as says it (owner, 2026-11-13: "cull … all the display aesthetics"): its photo on a plate, its name, one
 * muted stock line and the headline price (TCGplayer market, lib/data.ts refCents). No frame around the card (the plate is the
 * card), no set line (the name says the set), no 7-day figure and no "Compare N prices" cue: the whole card is the link. A plain
 * click opens the quick view (QuickView.tsx reads the data-qv attributes); the link itself stays for crawlers and new tabs.
 * Short classes from globals.css (.pc-*): a type page repeats the card hundreds of times, in the HTML and the payload.
 *
 * `deal` (the home page's deals, lib/data.ts deals): the same card with the store's price as the headline, TCGplayer's market
 * price beside it and the one badge a photo may carry, the saving. Never a badge without a saving.
 *
 * This file reads the catalogue and works out what the card says (`tileView`); TileFace.tsx draws it.
 */
export function tileView({ p, deal, lc, folded, eager }: TileProps): TileView {
  const ref = refCents(p.id);
  const e = summaryOf(p.id);
  const stores = e.inStockSources;
  const setInfo = releaseSetOf(p);
  const set = setInfo?.name;
  // Not out yet: a store "in stock" is taking pre-orders (2026-11-06, a box out 13 Nov showed "In stock").
  const pre = !!setInfo && isPreorder(setInfo);
  const name = shortName(p.name);
  const img = p.image ? imageAt(p.image, "400w") : null;
  const unit = deal ? STORE_NAME.get(deal.offer.source) ?? deal.offer.source : `${stores} store${stores === 1 ? "" : "s"}`;
  const open = deal ? true : stores > 0;
  // "Case available" (boxes and cases W7, from 2 Jan; DECISIONS.md): a booster box tile whose set's case is priced or in stock.
  // bx-only, on the photo's bottom corner, never in the View deals slot. The tile is a link, so the chip is a span that
  // BxTracker turns into a click to the case page (a link inside a link is not valid HTML).
  const kase = !deal && p.kind === "sealed" && sealedTier(p.sealedType ?? "") === 1 && caseLineOn()
    ? caseFor(p, productsInSet(p.setId), (id) => (refCents(id) ?? 0) > 0 || summaryOf(id).inStockSources > 0)
    : null;
  return {
    slug: p.slug,
    name,
    sub: [set, p.number].filter(Boolean).join(" · ") || undefined,
    img,
    alt: p.kind === "card" ? `${name} card` : name,
    k: p.kind === "sealed" ? shapeOf(p.sealedType ?? "") : undefined,
    lc,
    folded,
    eager,
    kase: kase?.slug,
    saving: deal?.saving,
    open,
    pre,
    unit,
    price: deal ? money(deal.offer.cents, deal.offer.currency) : money(ref),
    per: deal ? `market ${money(deal.market)}` : undefined,
  };
}

export function ProductTile(props: TileProps) {
  return <TileFace {...tileView(props)} />;
}

/**
 * A grid of products: two across on a phone, five on a desktop's 1320px column (a type page lists every product of its type, so
 * its cards are a size down from the home page's). `roomy`: the home shelf's four across.
 */
export function TileGrid({ items, roomy = false, strip = false }: { items: Product[]; roomy?: boolean; /** One row: it scrolls sideways where it does not fit. */ strip?: boolean }) {
  return (
    <div className={strip ? "pc-grid pc-strip" : roomy ? "wall pc-grid pc-grid-4" : "wall pc-grid"}>
      {items.map((p) => (
        <ProductTile key={p.id} p={p} />
      ))}
    </div>
  );
}

/** The home page's deals: one card a product, the store's price against TCGplayer's market price. */
export function DealGrid({ items, strip = false }: { items: Deal[]; strip?: boolean }) {
  return (
    <div className={strip ? "pc-grid pc-strip" : "pc-grid pc-grid-4"}>
      {items.map((d) => (
        <ProductTile key={d.p.id} p={d.p} deal={d} />
      ))}
    </div>
  );
}
