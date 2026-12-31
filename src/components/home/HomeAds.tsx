"use client";
// The home page's ads (owner, 2026-12-28: "move the ad positions to the very, very top … right under the hero"; "ads that actually look
// really really cool"). TCG Prices' own drawing (styles/shop.css .had-*): two wide shop fronts under the hero, eBay on white first (owner,
// 2026-12-30) and TCGplayer on the site's blue, and a display case each side of the hero's words (one slim strip on a narrower window).
//   • Browser only: the server sends an empty box of the final height, so no crawler reads an ad and nothing moves (CLS 0).
//   • TCGplayer's prices stay in US$. An eBay price is a listing the import holds on the visitor's own eBay, read under 26 hours ago;
//     without one the tile is a search with no price. Never Amazon, never "the cheapest", never a store row.
//   • Every link is rel sponsored through /go under home-browse-tcg, home-browse-ebay, home-hero-tcg or home-hero-ebay.
import { useEffect, useState, type ReactNode } from "react";
import { useMarket } from "@/components/ClientPrefs";
import { tcgAdPrice } from "@/lib/ad-price";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import type { HomeAdPool } from "@/lib/card-ads";
import { money } from "@/lib/format";
import { BROWSE_MIN, ebayHome, pickHomeAds, type HomeAdPick, type HomeAdPicks } from "@/lib/home-ads";
import { CaseTag } from "@/components/CaseTag";
import type { Market } from "@/lib/site-types";

type Shop = "tcg" | "ebay";
type Spot = "home-browse" | "home-hero";

function usePicks(pool: HomeAdPool): { picks: HomeAdPicks | null; market: Market } {
  const { market } = useMarket();
  const [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);
  return { picks: now ? pickHomeAds(pool, market, now) : null, market };
}

const hrefOf = (shop: Shop, t: HomeAdPick, market: Market, spot: Spot) => {
  if (shop === "tcg") return goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${spot}-tcg`);
  const home = ebayHome(market);
  return goHref({ url: t.live ? t.url : ebaySearchUrl(t.name, home), source: "ebay", market: home }, t.id, `${spot}-ebay`);
};
const priceOf = (shop: Shop, t: HomeAdPick, market: Market) => (shop === "tcg" ? tcgAdPrice(t.cents, market) : t.live ? money(t.cents, t.currency) : null);
const NAME = { tcg: "TCGplayer", ebay: "eBay" } as const;

function Out({ href, className, label, children }: { href: string; className: string; label: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="sponsored nofollow noopener" className={className} aria-label={label}>
      {children}
    </a>
  );
}

const Photo = ({ t }: { t: HomeAdPick }) => <img src={t.image.replace(/_200w\.jpg$/, "_400w.jpg")} alt={t.name} width={400} height={400} loading="lazy" decoding="async" />;

function Front({ shop, tiles, market, all, title, sub }: { shop: Shop; tiles: HomeAdPick[]; market: Market; all: string; title: string; sub: string }) {
  return (
    <section className={`had-front had-${shop}`} aria-label={`Ad: ${title}`}>
      <div className="had-say">
        <p className="had-shop">
          {NAME[shop]} <span className="had-ad">Ad</span>
        </p>
        <p className="had-title">{title}</p>
        <p className="had-sub">{sub}</p>
        <Out href={all} className="had-btn" label={title}>
          Shop {NAME[shop]}
        </Out>
      </div>
      <ul className="had-row">
        {tiles.map((t) => {
          const price = priceOf(shop, t, market);
          return (
            <li key={t.id}>
              <Out href={hrefOf(shop, t, market, "home-browse")} className="had-tile" label={`${t.name}${price ? `, ${price}` : ""}, on ${NAME[shop]}`}>
                <span className="had-plate">
                  <Photo t={t} />
                  <CaseTag name={t.name} />
                </span>
                <span className="had-name">{t.name}</span>
                <span className="had-price">{price ?? "See price"}</span>
              </Out>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Right under the hero, the page's full width. */
export function BrowseAds({ pool, tcgplayerUrl, className = "" }: { pool: HomeAdPool; tcgplayerUrl: string; className?: string }) {
  const { picks, market } = usePicks(pool);
  if (pool.tcg.length <= BROWSE_MIN) return null;
  const home = ebayHome(market);
  const live = picks?.browse.ebay[0]?.live;
  return (
    <div className={`had-browse ${className}`} data-ad={picks ? "home-browse" : undefined}>
      {picks && (
        <>
          <Front shop="ebay" market={market} tiles={picks.browse.ebay} title="Sealed cases and booster boxes on eBay" sub={live ? "Buy It Now prices, before postage" : "Live listings on your eBay"} all={goHref({ url: ebaySearchUrl("trading card game sealed booster box case", home), source: "ebay", market: home }, undefined, "home-browse-ebay")} />
          <Front shop="tcg" market={market} tiles={picks.browse.tcg} title="Sealed cases and booster boxes on TCGplayer" sub={market === "US" ? "Market prices today" : "Market prices, in US$"} all={goHref({ url: tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, "home-browse-tcg")} />
        </>
      )}
    </div>
  );
}

/** Inside the hero: a display case each side of the words, or a two-product strip under them. */
export function HeroAd({ pool }: { pool: HomeAdPool }) {
  const { picks, market } = usePicks(pool);
  const one = (shop: Shop) => {
    const t = picks?.hero[shop];
    if (!t) return null;
    const price = priceOf(shop, t, market);
    return (
      <Out href={hrefOf(shop, t, market, "home-hero")} className="had-glass" label={`Ad: ${t.name}${price ? `, ${price}` : ""}, on ${NAME[shop]}`}>
        <span className="had-plate">
          <Photo t={t} />
          <CaseTag name={t.name} />
        </span>
        <span className="had-foot">
          <span className="had-on">
            {NAME[shop]} <span className="had-ad">Ad</span>
          </span>
          <span className="had-name">{t.name}</span>
          <span className="had-price">{price ?? "See price"}</span>
        </span>
      </Out>
    );
  };
  return (
    <div className="had-hero" data-ad={picks ? "home-hero" : undefined}>
      <div className="had-case">{one("ebay")}</div>
      <div className="had-case">{one("tcg")}</div>
    </div>
  );
}
