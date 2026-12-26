import Link from "@/components/Link";
import { DealGrid } from "@/components/ProductTile";
import { InlineAds } from "@/components/InlineAds";
import { pushForMarket, type BoxingPush } from "@/lib/boxing-push";
import type { CardAds } from "@/lib/card-ads";
import type { Deal } from "@/lib/data";
import { money } from "@/lib/format";
import { imageAt } from "@/lib/image";

// The Boxing Day deals block (owner, 2026-12-25: "boxing day deals need to be more fancy and more ads to maximise our earning
// potential"): a bold band with today's real numbers (how many sealed products US stores sell 8%+ under TCGplayer's market price, the
// biggest gap, the cheapest of the four shown), today's four best deals, then the eBay and TCGplayer tiles (labelled Ad, read under
// the page tag "boxing"). Never a "was" price, an invented discount or a pop-up; the band is in the page, never over it.

export function BoxingDayDeals({
  push: season,
  market,
  deals,
  total,
  ads,
  search,
  href,
  where,
  grid = true,
  part = "all",
  className = "",
}: {
  part?: "all" | "band" | "ads";
  push: BoxingPush;
  /** The market the block is drawn for: the US reads "After-Christmas". "all" on the shared Boxing Day page. */
  market: string;
  deals: Deal[];
  total: number;
  ads: CardAds;
  search: { ebayQuery: string; tcgplayerUrl: string };
  href?: string;
  grid?: boolean;
  className?: string;
  /** Outside the US the deals are store prices 10%+ under the market's median store price (lib/data.ts storeDealsIn): no TCGplayer reference there. */
  where?: { label: string; basis: "tcgplayer" | "median" };
}) {
  if (!deals.length) return null;
  const push = pushForMarket(season, market);
  const four = deals.slice(0, 4);
  const best = Math.max(...deals.map((d) => d.saving));
  const cheapest = four.reduce(
    (a, d) => (d.offer.cents < a.offer.cents ? d : a),
    four[0],
  );
  // Today's deals' own product photos (TCGplayer's, hotlinked), fanned beside the words: real products, never drawn art.
  const photos = deals
    .flatMap((d) =>
      d.p.image ? [{ src: imageAt(d.p.image, "200w")!, alt: d.p.name }] : [],
    )
    .slice(0, 3);
  // The ads half alone, lower on the page, under the band at the top (owner, 2026-12-25: "it should go at the top").
  if (part === "ads")
    return (
      <div data-boxing-ads="" className={className}>
        <InlineAds ads={ads} search={search} page="boxing" boxing />
      </div>
    );
  return (
    <section
      aria-label={`${push.label} deals`}
      data-boxing-deals=""
      className={`boxing-deals ${className}`}
    >
      <div className="boxing-band">
        <div className="boxing-copy">
          <p className="boxing-kicker">
            {push.label} {push.year} · every card game
          </p>
          {/* A <p>, not a heading: the page's h2 outline stays as it was. */}
          <p className="boxing-h">{push.label} deals</p>
          <p className="boxing-line">
            <b>
              {total} sealed {total === 1 ? "product" : "products"}
            </b>{" "}
            {where?.basis === "median" ? (
              <>in stock at {where.label} stores 10% or more under the median store price today, up to </>
            ) : (
              <>in stock at US stores under TCGplayer&apos;s market price today, up to </>
            )}
            <b>{best}% under</b>. Compare before you spend those gift cards.
          </p>
          <div className="boxing-stats" aria-hidden="true">
            <span>
              <b>{total}</b> deals
            </span>
            <span>
              <b>{best}%</b> biggest gap
            </span>
            <span>
              <b>{money(cheapest.offer.cents, cheapest.offer.currency)}</b> from
            </span>
          </div>
          {href && (
            <Link href={href} className="boxing-cta">
              See every {push.label} deal →
            </Link>
          )}
        </div>
        {photos.length > 0 && (
          <div className="boxing-photos" aria-hidden="true">
            {photos.map((ph) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={ph.src}
                src={ph.src}
                alt={ph.alt}
                width={200}
                height={200}
                decoding="async"
              />
            ))}
          </div>
        )}
      </div>
      {part === "all" && (
        <div className="boxing-body">
          {grid && <DealGrid items={four} />}
          <div className={grid ? "mt-6" : ""}>
            <InlineAds ads={ads} search={search} page="boxing" boxing />
          </div>
        </div>
      )}
    </section>
  );
}
