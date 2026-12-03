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
function MiniRow({ brand, tiles, href, accent, tileHref, sub, noPrice }: { brand: React.ReactNode; tiles: AdTile[]; href: string; accent: string; tileHref: (t: AdTile) => string; sub?: string; noPrice?: boolean }) {
  return (
    // min-w-0: the row is a grid item, whose min-width is auto, so without it the row grew to the rail's content width (688px on
    // a 390px phone), the rail never scrolled and the card page laid out 713px wide (2026-11-03 phone audit).
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
        <span className="flex items-baseline gap-2">
          {brand}
          {sub && <span className="text-xs font-semibold text-muted">{sub}</span>}
        </span>
        <a href={href} rel="sponsored nofollow noopener" target="_blank" className="text-sm font-bold underline-offset-2 hover:underline" style={{ color: accent }}>
          See all →
        </a>
      </div>
      <div className="flex min-w-0 snap-x gap-2.5 overflow-x-auto overscroll-x-contain pb-1.5">
        {tiles.map((t) => (
          <a
            key={t.id}
            href={tileHref(t)}
            rel="sponsored nofollow noopener"
            target="_blank"
            title={`${t.name}${noPrice ? "" : ` · ${money(t.cents, t.currency)}`}${sub ? ` · ${sub}` : ""}`}
            aria-label={`${t.name}${noPrice ? "" : `, ${money(t.cents, t.currency)}`}${sub ? `, ${sub}` : ""}`}
            className="group flex h-[204px] w-[136px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-sm transition hover:border-[var(--ad-accent)] hover:shadow-md sm:w-[148px]"
            style={{ ["--ad-accent" as string]: accent }}
          >
            <span className="relative block h-[112px] shrink-0 overflow-hidden bg-white">
              {t.image && <img src={t.image} alt={t.name} loading="lazy" decoding="async" className="h-full w-full object-contain p-1.5" />}
            </span>
            <span className="mt-1.5 line-clamp-2 h-8 shrink-0 px-2 text-xs font-medium leading-4 text-muted group-hover:text-ink">{t.name}</span>
            <span className="mt-auto flex items-center justify-between gap-1 px-2 pb-2">
              <span className="truncate text-[15px] font-black tabular-nums leading-6 text-ink">{noPrice ? "View" : money(t.cents, t.currency)}</span>
              <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ background: accent }}>
                →
              </span>
            </span>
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
  const { market } = useMarket();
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
    <aside data-ad aria-label={showAmazon ? "Sponsored listings on eBay, TCGplayer and Amazon" : "Sponsored listings on eBay and TCGplayer"} className="promo-box grid gap-3 p-3">
      {showEbay && (
        <MiniRow
          brand={<EbayWord className="text-lg" />}
          tiles={ebayTiles}
          accent="#0064d2"
          href={goHref({ url: ebaySearchUrl(ebayQuery, searchMarket), source: "ebay", market: searchMarket }, undefined, `${tag}-ebay-strip-all`)}
          tileHref={(t) => goHref({ url: t.url, source: "ebay", market: ebayMarket }, t.id, `${tag}-ebay-strip`)}
          sub="Buy It Now"
        />
      )}
      {showTcg && (
        <MiniRow
          brand={<TcgWord className="text-base" />}
          tiles={tcgTiles}
          accent="#1f6fe5"
          href={goHref({ url: tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, `${tag}-tcg-strip-all`)}
          tileHref={(t) => goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${tag}-tcg-strip`)}
          sub="Market price"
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
        <span>Sponsored: {SITE.name} may earn a commission from eBay{showAmazon ? ", Amazon" : ""} and TCGplayer purchases, at no cost to you.{showAmazon ? " As an Amazon Associate we earn from qualifying purchases." : ""}{ebayMarket !== market && showEbay ? " eBay tiles from eBay US." : ""}{market !== "US" && showTcg ? " TCGplayer prices in US$." : ""}</span>
      </p>
    </aside>
  );
}
