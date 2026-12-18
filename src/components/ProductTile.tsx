import Link from "@/components/Link";
import { SITE } from "@/site.config";
import type { Product } from "@/lib/site-types";
import { imageAt } from "@/lib/image";
import { money } from "@/lib/format";
import { productsInSet, refCents, setById, summaryOf, type Deal } from "@/lib/data";
import { caseFor } from "@/lib/case-link";
import { sealedTier } from "@/lib/sealed-rank";
import { caseLineOn } from "@/components/CaseLine";
import { shortName } from "@/lib/names";
import { isPreorder } from "@/lib/preorders";

const STORE_NAME = new Map(SITE.stores.map((s) => [s.key as string, s.name]));

/**
 * A product, as little as says it (owner, 2026-11-13: "cull … all the display aesthetics"): its photo on a plate, its name, one
 * muted stock line and the headline price (TCGplayer market, lib/data.ts refCents). No frame around the card (the plate is the
 * card), no set line (the name says the set), no 7-day figure and no "Compare N prices" cue: the whole card is the link. A plain
 * click opens the quick view (QuickView.tsx reads the data-qv attributes); the link itself stays for crawlers and new tabs.
 * Short classes from globals.css (.pc-*): a type page repeats the card hundreds of times, in the HTML and the payload.
 *
 * `deal` (the home page's deals, lib/data.ts deals): the same card with the store's price as the headline, TCGplayer's market
 * price beside it and the one badge a photo may carry, the saving. Never a badge without a saving.
 */
export function ProductTile({ p, deal, lc, folded, eager }: { p: Product; deal?: Deal; /** FilterGrid.tsx: what its bar sorts and filters by, and whether the tile starts folded away. */ lc?: string; folded?: boolean; /** The first row of a list page: its photo is on the first screen, so it loads at once (design pass 2026-12-16: lazy photos there waited for layout and slowed the largest paint). */ eager?: boolean }) {
  const ref = refCents(p.id);
  const e = summaryOf(p.id);
  const stores = e.inStockSources;
  const setInfo = setById(p.setId);
  const set = setInfo?.name;
  // Not out yet: a store "in stock" is taking pre-orders (2026-11-06, a box out 13 Nov showed "In stock").
  const pre = !!setInfo && isPreorder(setInfo);
  const name = shortName(p.name);
  const img = p.image ? imageAt(p.image, "400w") : null;
  const unit = deal ? STORE_NAME.get(deal.offer.source) ?? deal.offer.source : `${stores} store${stores === 1 ? "" : "s"}`;
  const open = deal ? true : stores > 0;
  const state = pre ? "Pre-order" : "In stock";
  // "Case available" (boxes and cases W7, from 2 Jan; DECISIONS.md): a booster box tile whose set's case is priced or in stock.
  // bx-only, on the photo's bottom corner, never in the View deals slot. The tile is a link, so the chip is a span that
  // BxTracker turns into a click to the case page (a link inside a link is not valid HTML).
  const kase = !deal && p.kind === "sealed" && sealedTier(p.sealedType ?? "") === 1 && caseLineOn()
    ? caseFor(p, productsInSet(p.setId), (id) => (refCents(id) ?? 0) > 0 || summaryOf(id).inStockSources > 0)
    : null;
  return (
    <Link
      href={`/card/${p.slug}`}
      data-qv={p.slug}
      data-qv-name={name}
      data-qv-sub={[set, p.number].filter(Boolean).join(" · ") || undefined}
      data-qv-img={img ?? undefined}
      data-lc={lc}
      className={folded ? "group pc-link lc-x" : "group pc-link"}
    >
      {/* The photo on its plate (globals.css .plate): white in light mode, a light plate in dark mode, so a store's white-backed
          photo is never a glaring square on a dark page. */}
      <div className="plate pc-plate">
        {img ? <img src={img} alt={p.kind === "card" ? `${name} card` : name} loading={eager ? "eager" : "lazy"} decoding="async" width={400} height={400} className="pc-img" /> : <div className="pc-noimg">No image yet</div>}
        {kase && (
          <span className="bx-only pc-chip" role="link" tabIndex={0} data-case-chip={`/card/${kase.slug}`} data-ad="case-chip" data-tier="case">
            Case available
          </span>
        )}
        {deal && (
          // One discount definition (owner's UX review, P1 8): the badge says what it is measured against; the title explains it.
          <span className="pc-badge" title={`${deal.saving}% under TCGplayer's market price (what this product sold for recently on TCGplayer, in US$)`}>
            {deal.saving}% under market
          </span>
        )}
      </div>
      <div className="card-body pc-body">
        <p className="pc-name">{name}</p>
        <div className="mt-auto">
          {/* Where it can be bought, in one quiet line: only the dot carries the state's colour (calm palette). A card too narrow
              for the count drops it (globals.css .card-body); the line's title keeps the whole sentence. */}
          <p className={`pc-stock ${open ? (pre ? "pc-pre" : "pc-open") : "pc-sold"}`} title={open ? `${state} at ${unit}` : "Sold out at every store we track"}>
            {open ? (
              <>
                {state}
                <span className="stock-unit"> · {unit}</span>
              </>
            ) : (
              "Sold out"
            )}
          </p>
          <p className="pc-row">
            <span className="pc-price">{deal ? money(deal.offer.cents, deal.offer.currency) : money(ref)}</span>
            <span className="pc-per">{deal ? `market ${money(deal.market)}` : "market"}</span>
          </p>
          {/* A/B v1 (lib/xp.ts, 18 to 31 Dec 2026): a visible "View deals" button on a tile that can be bought; it opens the same quick
              view the tile does. In the HTML for everyone with `hidden`; the boot script's CSS draws it for arm b before first paint. A
              plain span, not <XpShow>: a type page repeats the tile hundreds of times. */}
          {open && (
            <span data-xps="v1-b" hidden>
              <span className="btn-primary mt-2 flex w-full justify-center py-1.5 text-sm">View deals</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

/**
 * A grid of products: two across on a phone, five on a desktop's 1200px column (a type page lists every product of its type, so
 * its cards are a size down from the home page's). `roomy`: the home shelf's four across.
 */
export function TileGrid({ items, roomy = false }: { items: Product[]; roomy?: boolean }) {
  return (
    <div className={roomy ? "pc-grid pc-grid-4" : "pc-grid"}>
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
