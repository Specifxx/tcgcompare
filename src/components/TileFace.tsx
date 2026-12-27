// The product card's markup, from plain values only (ProductTile.tsx works them out from the catalogue). No server import and no
// "use client": the shelves draw it on the server, and a long list draws it through TileList.tsx, which sends each card's values
// once instead of its whole markup a second time (DECISIONS.md, "Long lists are sent once").
import Link from "@/components/Link";

export interface TileView {
  slug: string;
  name: string;
  /** The quick view's line under the name: set and number. */
  sub?: string;
  img: string | null;
  alt: string;
  /** The product's shape, which lights its plate (list/TypeArt.tsx). */
  k?: string;
  lc?: string;
  folded?: boolean;
  eager?: boolean;
  /** The set's case page, when the photo carries the "Case available" chip. */
  kase?: string;
  /** Percent under TCGplayer's market price: a deal's one badge. */
  saving?: number;
  /** Only the link, its name and its price: a folded card before the page is awake (TileList.tsx). */
  lite?: boolean;
  /** At least one store sells it now. */
  open: boolean;
  pre: boolean;
  /** "3 stores", or the deal's store. */
  unit: string;
  price: string;
  per?: string;
}

export function TileFace({ slug, name, sub, img, alt, k, lc, folded, eager, kase, saving, open, pre, unit, price, per = "market", lite }: TileView) {
  const state = pre ? "Pre-order" : "In stock";
  // The same <a> either way, so the filter bar (ListControls.tsx) keeps hold of it when the rest of the card arrives.
  const body = lite ? <>{name} {price}</> : null;
  return (
    <Link
      href={`/card/${slug}`}
      data-qv={slug}
      data-qv-name={name}
      data-qv-sub={lite ? undefined : sub}
      data-qv-img={lite ? undefined : img ?? undefined}
      data-lc={lc}
      className={folded ? "group pc-link lc-x" : "group pc-link"}
    >
      {body ?? (
        <>
          {/* The photo on its plate (globals.css .plate): white in light mode, a light plate in dark mode, so a store's white-backed
              photo is never a glaring square on a dark page. */}
          <div className="plate pc-plate" data-k={k}>
            {img ? <img src={img} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" width={400} height={400} className="pc-img" /> : <div className="pc-noimg">No image yet</div>}
            {kase && (
              <span className="bx-only pc-chip" role="link" tabIndex={0} data-case-chip={`/card/${kase}`} data-ad="case-chip" data-tier="case">
                Case available
              </span>
            )}
            {saving != null && (
              // One discount definition (owner's UX review, P1 8): the badge says what it is measured against; the title explains it.
              <span className="pc-badge" title={`${saving}% under TCGplayer's market price (what this product sold for recently on TCGplayer, in US$)`}>
                {saving}% under market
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
                <span className="pc-price">{price}</span>
                <span className="pc-per">{per}</span>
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
        </>
      )}
    </Link>
  );
}
