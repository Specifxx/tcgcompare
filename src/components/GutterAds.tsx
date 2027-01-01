"use client";
// The side rails (owner, 2026-12-06: "a couple of cards or sealed products in rectangles on the left and right side that kinda blend
// into the background … the Ad disclosure in extremely small fine print … only where there is empty side space"). eBay on
// the left and TCGplayer on the right of a wide window (owner, 2026-12-30: "get more eBay ads more attention"), from the import's own
// picks (lib/card-ads.ts, lib/ebay-turn.ts: no request, no extra eBay call).
//
//   • Only where it fits: from GUTTER_MIN px wide, sized to the empty space either side of the 1272px page (globals.css `.gutter-ads`),
//     never over the page, the header or the footer. Absolutely placed in the layout's <main>, so nothing moves when it mounts (CLS 0).
//   • Browser only: nothing in the server HTML (no SEO change). No card, no border, no background: the tiles take the page's own text colour.
//   • Labelled "Ad" in extremely small print, rel sponsored through goHref, under `gutter-ebay` and `gutter-tcg`. Never Amazon.
//   • Never in the app (.capacitor-native). Static: nothing animates, opens or covers anything.
//   • `sides`: "both" (the default) draws the left and right rails from the same tiles; "right" draws the right rail only.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { CardAds } from "@/lib/card-ads";
import { goHref } from "@/lib/affiliate";
import { tcgAdPrice, TCG_USD_NOTE } from "@/lib/ad-price";
import { dealPairs } from "@/lib/ebay-turn";
import { useRailTop } from "@/lib/use-rail-top";
import { CaseTag } from "./CaseTag";
import { ebayTurnLink } from "./ebay-turn-link";
import { usePageRailTiles } from "./PhoneTcgAds";
import { useMarket } from "./ClientPrefs";

/** The narrowest window with room for a rail either side of the page's 1272px content (about 136px each). */
export const GUTTER_MIN = 1600;
/** Up to this many tiles across both rails. */
export const GUTTER_TILES = 10;
/** Tiles per side. */
export const PER_SIDE = 5;

/** ON since 2026-12-06 (owner: side rails on the empty wide-screen sides, two TCGplayer cards each side). */
// Side rails OFF 21 to 30 Dec 2026 ("too much of us, repels people").
/** ON again (owner, 2026-12-30: "Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides"; "for
 *  pages like the homepage … put it on the sides"). */
export const GUTTER_ADS_ON: boolean = false; // off (owner, 1 Jan 2027): 4 clicks of ~720 on the five main sites

export function GutterAds(props: { ads: CardAds; search?: { ebayQuery: string; tcgplayerUrl: string }; sides?: "both" | "right" }) {
  if (!GUTTER_ADS_ON) return null;
  return <GutterAdsOn {...props} />;
}

function GutterAdsOn({ ads, sides = "both" }: { ads: CardAds; sides?: "both" | "right" }) {
  const [wide, setWide] = useState(false);
  const { market } = useMarket();
  useEffect(() => {
    // Premium members see all ads (2026-12-02): no ad-free check here, only the native app.
    if (document.documentElement.matches(".capacitor-native")) return;
    const mq = window.matchMedia(`(min-width: ${GUTTER_MIN}px)`);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  // A page about one game or set shows that game's cases and boxes (owner, 2026-12-31); every other page the site's line-up.
  const mine = usePageRailTiles();
  const top = useRailTop(wide, usePathname() || "/");
  if (!wide || top === null) return null;

  // The products are dealt between the two, so none shows twice: eBay takes the left rail, TCGplayer the right.
  const now = Date.now();
  const { left, right } = splitSides(dealPairs((mine ?? ads.tcgplayer).filter((t) => t.image).slice(0, GUTTER_TILES), market, now));
  const ebay = left.map((t): RailTile => ({ id: t.id, image: t.image!, name: t.name, ...ebayTurnLink(t, market, now, "gutter-ebay") }));
  const tcg = right.map((t): RailTile => ({ id: t.id, image: t.image!, name: t.name, price: tcgAdPrice(t.cents, market), href: goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "gutter-tcg") }));
  const note = market === "US" ? undefined : TCG_USD_NOTE;
  return (
    <>
      {sides === "both" && ebay.length >= PER_SIDE && <Rail side="left" shop="eBay" tiles={ebay} top={top} />}
      {tcg.length >= PER_SIDE && <Rail side="right" shop="TCGplayer" tiles={tcg} note={note} top={top} />}
    </>
  );
}


/**
 * Most popular first at the top of BOTH rails (owner, 2026-12-08): the tiles come ranked (lib/card-ads.ts `sealedRailAds`) and are
 * dealt alternately, the best top left, the second top right, the third second left, and so on, up to PER_SIDE each. The banners are
 * off, so no tile is held back for them. Pure, for the tests.
 */
export function splitSides<T>(tiles: T[]): { left: T[]; right: T[] } {
  const left: T[] = [];
  const right: T[] = [];
  tiles.forEach((t, i) => {
    const side = i % 2 === 0 ? left : right;
    if (side.length < PER_SIDE) side.push(t);
  });
  return { left, right };
}

type RailTile = { id: number; href: string; image: string; name: string; price: string | null };

function Rail({ side, shop, tiles, note, top }: { side: "left" | "right"; shop: "eBay" | "TCGplayer"; tiles: RailTile[]; note?: string; top: number }) {
  return (
    <div className={`gutter-ads gutter-ads-${side}`} data-ad="gutter" style={top ? { top } : undefined}>
      <p className="gutter-ad-label" title={note}>Ad · {shop}</p>
      <ul role="list" className="gutter-list">
        {tiles.map((t) => (
          <li key={t.id}>
            <a href={t.href} rel="sponsored nofollow noopener" target="_blank" className="group block" aria-label={`${t.name}${t.price ? `, ${t.price}` : ""}, on ${shop} (sponsored)`}>
              <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={160} height={213} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain opacity-90 transition-opacity group-hover:opacity-100" />
                <CaseTag name={t.name} />
              </span>
              <span className="mt-1 line-clamp-1 block text-[11px] leading-4 opacity-70">{t.name}</span>
              {t.price && <span className="block text-xs font-semibold tabular-nums opacity-80">{t.price}</span>}
              {shop === "eBay" && <span className="mt-1 block rounded bg-[#0064d2] py-0.5 text-center text-[10px] font-bold leading-4 text-white">View on eBay</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
