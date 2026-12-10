"use client";
// The small card ad pair (lib/card-ads.ts): a slim box of real cards with
// their photos and today's prices, eBay (live Buy It Now in the visitor's
// market) beside TCGplayer (market price). Labelled "Ad" and disclosed. Since
// 2026-11-13 (owner) it draws ONLY in the quick view: the pages carry the one native block (InlineAds.tsx) instead.
// Pages are cached for everyone, so the server sends every market's tiles and
// the visitor's market is picked here.
import { SITE } from "@/site.config";
import type { Market } from "@/lib/site-types";
import type { AdTile, CardAds } from "@/lib/card-ads";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { tcgAdPrice, TCG_FX_NOTE } from "@/lib/ad-price";
import { useMarket } from "./ClientPrefs";
import { EbayWord } from "./EbayCallout";

const EBAY_SEARCH_MARKETS = ["US", "UK", "AU", "CA"] as const;
const MIN_TILES = 4;

function TcgWord({ className = "" }: { className?: string }) {
  return (
    <span className={`font-black tracking-tight ${className}`} aria-label="TCGplayer">
      <span className="text-ink">TCG</span>
      <span style={{ color: "#4fa3ff" }}>player</span>
    </span>
  );
}

function AmazonWord({ className = "" }: { className?: string }) {
  // Plain text: no Amazon logo or orange (Associates rule 2).
  return (
    <span className={`font-black tracking-tight text-ink ${className}`} aria-label="Amazon">
      amazon
    </span>
  );
}

function AdLabel() {
  return <span className="ad-pill">Ad</span>;
}

/**
 * One retailer's row of the quick view's ad pair. Since 2026-12-03 (owner: "the quick view ad pairs should be bigger and better,
 * right now each card is small") each card is 136px wide (148px from sm): a 112px photo on white, the product's name on two lines
 * and its price in large type beside an arrow in the retailer's colour; the whole card is the link. The brand and "See all" sit on
 * a line above, so the cards get the row's whole width. Every height is fixed (CLS 0).
 */
function MiniRow({ brand, tiles, href, accent, tileHref, sub, noPrice, price = (t) => money(t.cents, t.currency) }: { brand: React.ReactNode; tiles: AdTile[]; href: string; accent: string; tileHref: (t: AdTile) => string; sub?: string; noPrice?: boolean; /** the tile's price text (TCGplayer: the visitor's currency, lib/ad-price.ts) */ price?: (t: AdTile) => string }) {
  // Rift Compare's exact ad look (owner, 2026-12-06: "copy RiftCompare's code for this exactly"): TCGEmpire's EbayAdCarouselLive,
  // the compact tiles (w-24, a 3:4 photo, the price under it) in one row under a header line with the wordmark and "Ad · sub".
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center gap-2">
        {brand}
        {sub && <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">{sub}</span>}
        <a href={href} rel="sponsored nofollow noopener" target="_blank" className="ml-auto text-xs font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
          See all →
        </a>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tiles.map((t) => (
          <a
            key={t.id}
            href={tileHref(t)}
            rel="sponsored nofollow noopener"
            target="_blank"
            title={`${t.name}${noPrice ? "" : ` · ${price(t)}`}${sub ? ` · ${sub}` : ""}`}
            aria-label={`${t.name}${noPrice ? "" : `, ${price(t)}`}${sub ? `, ${sub}` : ""}`}
            className="flex w-24 shrink-0 flex-col rounded-lg border border-line bg-surface p-2 transition-colors hover:border-[#0064d2]/60 hover:bg-raised"
            style={{ ["--ad-accent" as string]: accent }}
          >
            <span className="block aspect-[3/4] w-full overflow-hidden rounded bg-raised">
              {t.image && <img src={t.image} alt={t.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
            </span>
            <span className="mt-1 text-sm font-extrabold tabular-nums text-ink">{noPrice ? "View" : price(t)}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

/**
 * The small pair (owner, 2026-10-29: "much smaller … near the top … not
 * intrusive"): one slim box of little eBay and TCGplayer tiles under a card or
 * sealed page's own price and Buy button, and in the quick view. /go tags keep
 * `-mini` in the page name, as before, so earlier reports still line up.
 */
export function CompactCardAds({ ads, page, ebayQuery, tcgplayerUrl, limit = 10 }: { ads: CardAds; page: string; ebayQuery: string; tcgplayerUrl: string; limit?: number; /** kept for callers: every pair is the big one since 2026-12-03 */ large?: boolean }) {
  const { market, fx } = useMarket();
  const own = ads.ebay[market] ?? [];
  const useOwn = own.length >= MIN_TILES;
  const ebayTiles = (useOwn ? own : ads.ebay.US ?? []).slice(0, limit);
  const ebayMarket: Market = useOwn ? market : "US";
  const tcgTiles = ads.tcgplayer.slice(0, limit);
  const showEbay = ebayTiles.length >= MIN_TILES;
  const showTcg = tcgTiles.length >= MIN_TILES;
  const amazonTiles = (ads.amazon ?? []).slice(0, limit);
  // Amazon is not a top paid placement (owner, 2026-11-12): eBay and TCGplayer only.
  const showAmazon = false as boolean;
  if (!showEbay && !showTcg && !showAmazon) return null;
  const searchMarket = (EBAY_SEARCH_MARKETS as readonly string[]).includes(market) ? (market as (typeof EBAY_SEARCH_MARKETS)[number]) : "US";
  const tag = `${page}-mini`;
  return (
    <aside data-ad aria-label={showAmazon ? "Ad: listings on eBay, TCGplayer and Amazon" : "Ad: listings on eBay and TCGplayer"} className="promo-box grid gap-3 p-3">
      {showEbay && (
        <MiniRow
          brand={<span className="flex items-center gap-2"><EbayWord className="text-sm" /><span className="text-[11px] font-semibold uppercase tracking-wide text-muted">Ad · live listings on eBay</span></span>}
          tiles={ebayTiles}
          accent="#0064d2"
          href={goHref({ url: ebaySearchUrl(ebayQuery, searchMarket), source: "ebay", market: searchMarket }, undefined, `${tag}-ebay-strip-all`)}
          tileHref={(t) => goHref({ url: t.url, source: "ebay", market: ebayMarket }, t.id, `${tag}-ebay-strip`)}
          sub=""
        />
      )}
      {showTcg && (
        <MiniRow
          brand={<span className="flex items-center gap-2"><TcgWord className="text-sm" /><span className="text-[11px] font-semibold uppercase tracking-wide text-muted">Ad · market price</span></span>}
          tiles={tcgTiles}
          accent="#1f6fe5"
          href={goHref({ url: tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, `${tag}-tcg-strip-all`)}
          tileHref={(t) => goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${tag}-tcg-strip`)}
          price={(t) => tcgAdPrice(t.cents, market, fx)}
          sub=""
        />
      )}
      {showAmazon && (
        <MiniRow
          brand={<AmazonWord className="text-[11px]" />}
          tiles={amazonTiles}
          accent="#475569"
          noPrice
          href={goHref({ url: amazonTiles[0].url, source: "amazon", market: "US" }, undefined, `${tag}-amazon-strip-all`)}
          tileHref={(t) => goHref({ url: t.url, source: "amazon", market: "US" }, t.id, `${tag}-amazon-strip`)}
          sub="on Amazon"
        />
      )}
      <p className="flex items-center gap-2 text-xs leading-tight text-muted">
        <AdLabel />
        <span>Ad: {SITE.name} may earn a commission from eBay{showAmazon ? ", Amazon" : ""} and TCGplayer purchases, at no cost to you.{showAmazon ? " As an Amazon Associate we earn from qualifying purchases." : ""}{ebayMarket !== market && showEbay ? " eBay tiles from eBay US." : ""}{market !== "US" && showTcg ? ` ${TCG_FX_NOTE}` : ""}</span>
      </p>
    </aside>
  );
}
