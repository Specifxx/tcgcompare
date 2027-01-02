"use client";
// The quick view's two ad blocks (owner, 2026-12-28: "the ad listings [should] take up more of the page on the right side, and they
// should be above the price rows ... for TCG Player it can be on the left side ... under the image of the product"): eBay's live
// listings, a sideways row across the top of the right column, and TCGplayer's listings, a list under the photo. Until then they were
// one small pair under the price rows. This product's own listing leads each, then other products of its set (lib/card-ads.ts, the
// import's own results: no eBay call). Labelled Ad, tagged links, eBay and TCGplayer only. Each tile ends in the green "View deal"
// (owner, 2027-01-02). With no eBay listing in the data the block is tagged search tiles, "Check on eBay", no price and no API call.
// The quick view and, since 2026-12-30, the product pages draw them (`page`: its own click tag, and no room kept for a Close button).
import { checkButtonLabel } from "@/lib/buy-button";
import type { ReactNode } from "react";
import type { Market, Offer } from "@/lib/site-types";
import type { AdTile, CardAds } from "@/lib/card-ads";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { tcgAdPrice } from "@/lib/ad-price";
import { useMarket } from "./ClientPrefs";
import { EbayWord } from "./EbayCallout";

const EBAY_SEARCH_MARKETS = ["US", "UK", "AU", "CA"] as const;
const REL = "sponsored nofollow noopener";
/** /go tags keep the old pair's `quickview-mini` names, so earlier reports still line up. */
const QUICK_TAG = "quickview-mini";
const PAGE_TAG = "item-page";
const EBAY_MOST = 8;
const TCG_MOST = 5;
const EBAY_SEARCHES = 5;

/** The product the quick view is open on: its own listings lead both blocks. */
export interface QuickAdProduct {
  id: number;
  name: string;
  img: string | null;
  offers: Offer[];
}

const ownTile = (p: QuickAdProduct, o: Offer): AdTile => ({ id: p.id, slug: "", name: p.name, image: p.img, cents: o.cents, currency: o.currency, url: o.url, ref: null });

/** eBay's tiles for one market: its own listings, else eBay US's (said so in the header), this product's first. */
export function quickEbayTiles(product: QuickAdProduct, ads: CardAds | undefined, market: Market): { tiles: AdTile[]; market: Market } {
  const of = (m: Market) => {
    const own = product.offers.filter((o) => o.source === "ebay" && o.market === m && o.inStock && !o.stale && o.cents > 0).sort((a, b) => a.cents - b.cents);
    return [...own.map((o) => ownTile(product, o)), ...(ads?.ebay[m] ?? []).filter((t) => t.id !== product.id)].slice(0, EBAY_MOST);
  };
  const local = of(market);
  return local.length || market === "US" ? { tiles: local, market } : { tiles: of("US"), market: "US" };
}

/** TCGplayer's tiles, this product's own listing first. Always US$, the currency it charges. */
export function quickTcgTiles(product: QuickAdProduct, ads: CardAds | undefined): AdTile[] {
  const own = product.offers.find((o) => o.source === "tcgplayer" && o.market === "US" && o.inStock && !o.stale && o.cents > 0);
  return [...(own ? [ownTile(product, own)] : []), ...(ads?.tcgplayer ?? []).filter((t) => t.id !== product.id)].slice(0, TCG_MOST);
}

function Head({ brand, note, href, more, className = "" }: { brand: ReactNode; note: string; href: string; more: string; className?: string }) {
  return (
    <div className={`mb-2 flex items-baseline gap-2 whitespace-nowrap text-xs text-muted ${className}`}>
      {brand}
      <span className="min-w-0 truncate">{note}</span>
      <a href={href} rel={REL} target="_blank" className="ml-auto shrink-0 font-semibold text-brand-strong underline-offset-2 hover:underline">
        {more} <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}

const EDGE = "rounded-lg border border-line bg-surface transition-colors hover:border-brand";

export function QuickEbayAds({ product, ads, query, page = false, className = "" }: { product: QuickAdProduct; ads?: CardAds; /** the "Search eBay" link's words: this product */ query?: string | null; page?: boolean; className?: string }) {
  const { market } = useMarket();
  const TAG = page ? PAGE_TAG : QUICK_TAG;
  const { tiles, market: from } = quickEbayTiles(product, ads, market);
  const searchMarket = (EBAY_SEARCH_MARKETS as readonly string[]).includes(market) ? (market as (typeof EBAY_SEARCH_MARKETS)[number]) : "US";
  // The seller's own currency; a US listing says US$ to a visitor elsewhere.
  const price = (t: AdTile) => (t.currency === "USD" ? tcgAdPrice(t.cents, market) : money(t.cents, t.currency));
  const search = goHref({ url: ebaySearchUrl(query || product.name, searchMarket), source: "ebay", market: searchMarket }, product.id, `${TAG}-ebay-strip-all`);
  // No listing in the data (owner, 2027-01-02: "WE SHOULD STILL HAVE SOME EBAY ADS ... JUST NOT USING THE API"): this product and others
  // of its set as tagged eBay searches. No price is claimed and eBay is never asked.
  if (!tiles.length) {
    const own = { id: product.id, name: product.name, image: product.img };
    const looks = [own, ...(ads?.tcgplayer ?? []).filter((t) => t.id !== product.id)].filter((t) => t.image).slice(0, EBAY_SEARCHES);
    return (
      <aside data-ad data-ebay-searches="" aria-label="Ad: searches on eBay" className={`min-w-0 ${className}`}>
        <Head brand={<EbayWord className="text-base" />} note="Ad" href={search} more="Search eBay" className={page ? "" : "lg:pr-12"} />
        <ul role="list" className="qv-ebay flex gap-2 overflow-x-auto pb-1 lg:gap-3">
          {(looks.length ? looks : [own]).map((t) => (
            <li key={t.id}>
              <a href={t.id === product.id ? search : goHref({ url: ebaySearchUrl(t.name, searchMarket), source: "ebay", market: searchMarket }, t.id, `${TAG}-ebay-search`)} rel={REL} target="_blank" title={t.name} aria-label={`${t.name}: check on eBay`} className={`${EDGE} flex h-full flex-col p-2`}>
                <span className="plate block aspect-[5/4] w-full">{t.image && <img src={t.image} alt={t.name} loading="lazy" decoding="async" className="h-full w-full object-contain p-1 mix-blend-multiply" />}</span>
                <span className="mt-1.5 line-clamp-2 min-h-8 text-xs leading-4 text-muted">{t.name}</span>
                <span className="mt-1.5 flex h-8 items-center justify-center whitespace-nowrap rounded-md bg-[#15803d] text-xs font-bold text-[#ffffff]" aria-hidden="true">
                  {checkButtonLabel("ebay")}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </aside>
    );
  }
  return (
    <aside data-ad aria-label="Ad: listings on eBay" className={`min-w-0 ${className}`}>
      {/* The room on the right from lg is Close's: it never sits on the link. */}
      <Head brand={<EbayWord className="text-base" />} note={`Ad · live listings${from !== market ? " on eBay US" : ""}`} href={search} more="Search eBay" className={page ? "" : "lg:pr-12"} />
      <ul role="list" className="qv-ebay flex gap-2 overflow-x-auto pb-1 lg:gap-3">
        {tiles.map((t, i) => (
          <li key={`${t.id}-${i}`}>
            <a href={goHref({ url: t.url, source: "ebay", market: from }, t.id, `${TAG}-ebay-strip`)} rel={REL} target="_blank" title={t.name} aria-label={`${t.name}, ${price(t)}, on eBay`} className={`${EDGE} flex h-full flex-col p-2`}>
              <span className="plate block aspect-[5/4] w-full">{t.image && <img src={t.image} alt={t.name} loading="lazy" decoding="async" className="h-full w-full object-contain p-1 mix-blend-multiply" />}</span>
              <span className="mt-1.5 line-clamp-2 min-h-8 text-xs leading-4 text-muted">{t.name}</span>
              <span className="mt-1 whitespace-nowrap text-base font-bold leading-5 tabular text-ink">{price(t)}</span>
              <span className="mt-1.5 flex h-8 items-center justify-center whitespace-nowrap rounded-md bg-[#15803d] text-xs font-bold text-[#ffffff]" aria-hidden="true">
                View deal
              </span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function QuickTcgAds({ product, ads, search, marketPrice = false, page = false, className = "" }: { product: QuickAdProduct; ads?: CardAds; search?: string | null; /** a single card's figures are TCGplayer's market price, not a listing's */ marketPrice?: boolean; page?: boolean; className?: string }) {
  const { market } = useMarket();
  const TAG = page ? PAGE_TAG : QUICK_TAG;
  const tiles = quickTcgTiles(product, ads);
  if (!tiles.length) return null;
  return (
    <aside data-ad aria-label="Ad: TCGplayer" className={`min-w-0 ${className}`}>
      <Head
        brand={
          <span className="text-sm font-black tracking-tight" aria-label="TCGplayer">
            <span className="text-ink">TCG</span>
            <span className="text-brand">player</span>
          </span>
        }
        note={marketPrice ? "Ad · market price" : "Ad · live listings"}
        href={goHref({ url: search || tiles[0].url, source: "tcgplayer", market: "US" }, undefined, `${TAG}-tcg-strip-all`)}
        more="See all"
      />
      <ul role="list" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {tiles.map((t) => (
          <li key={t.id} className="w-60 shrink-0 lg:w-full">
            <a href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${TAG}-tcg-strip`)} rel={REL} target="_blank" title={t.name} aria-label={`${t.name}, ${tcgAdPrice(t.cents, market)}, on TCGplayer`} className={`${EDGE} flex h-full items-center gap-2.5 p-1.5 pr-2.5`}>
              <span className="plate block h-12 w-12 shrink-0">{t.image && <img src={t.image} alt={t.name} loading="lazy" decoding="async" className="h-full w-full object-contain p-0.5 mix-blend-multiply" />}</span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-xs leading-4 text-muted">{t.name}</span>
                <span className="block whitespace-nowrap text-sm font-bold leading-5 tabular text-ink">{tcgAdPrice(t.cents, market)}</span>
              </span>
              <span className="shrink-0 rounded-md bg-[#15803d] px-2.5 py-1.5 text-xs font-bold text-[#ffffff]" aria-hidden="true">
                View deal
              </span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
