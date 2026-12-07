"use client";
// The side rails (owner, 2026-12-06: "a couple of cards or sealed products in rectangles on the left and right side that kinda blend
// into the background … the Ad disclosure in extremely small fine print … only where there is empty side space"). Two TCGplayer
// tiles on the left and two on the right of a wide window, from the import's own picks (lib/card-ads.ts: no request, no extra eBay call).
//
//   • Only where it fits: from GUTTER_MIN px wide, sized to the empty space either side of the 1152px page (globals.css `.gutter-ads`),
//     never over the page, the header or the footer. Absolutely placed in the layout's <main>, so nothing moves when it mounts (CLS 0).
//   • Browser only: nothing in the server HTML (no SEO change). No card, no border, no background: the tiles take the page's own text colour.
//   • Labelled "Ad" in extremely small print, rel sponsored through goHref, tagged tcg_gutter, surface gutter_ads. TCGplayer only, never eBay.
//   • Never in the app (.capacitor-native). Static: nothing animates, opens or covers anything.
//   • `sides`: "both" (the default) draws the left and right rails from the same tiles; "right" draws the right rail only.
import { useEffect, useState } from "react";
import type { AdTile, CardAds } from "@/lib/card-ads";
import { goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { useMarket } from "./ClientPrefs";

/** The banner pair shows the first BANNER_MAX tiles; the rails start after them when enough are left, so a page never shows the same product twice. */
const BANNER_MAX = 3;
/** The narrowest window with room for a rail either side of the page's 1152px content (about 144px each): 1440px laptops up. */
export const GUTTER_MIN = 1440;
/** Up to this many tiles across both rails. */
export const GUTTER_TILES = 10;
/** Tiles per side. */
export const PER_SIDE = 5;

/** ON since 2026-12-06 (owner: side rails on the empty wide-screen sides, two TCGplayer cards each side). */
export const GUTTER_ADS_ON = true;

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
  if (!wide) return null;

  const tiles = pastBanner(ads.tcgplayer.filter((t) => t.image));
  const { left, right } = splitSides(tiles);
  const us = market === "US";
  return (
    <>
      {sides === "both" && left.length >= PER_SIDE && <Rail side="left" tiles={left} us={us} />}
      {right.length >= PER_SIDE && <Rail side="right" tiles={right} us={us} />}
    </>
  );
}

/** The tiles after the banner's first BANNER_MAX, so a page never shows the same card twice; all of them when too few are left. Pure. */
export function pastBanner<T>(tiles: T[]): T[] {
  const rest = tiles.slice(BANNER_MAX);
  return (rest.length >= PER_SIDE * 2 ? rest : tiles).slice(0, GUTTER_TILES);
}

/** Left then right, sharing the tiles evenly (the left takes the extra one) up to PER_SIDE each, so a short pool never leaves one side empty. Pure. */
export function splitSides<T>(tiles: T[]): { left: T[]; right: T[] } {
  const left = Math.min(PER_SIDE, Math.ceil(tiles.length / 2));
  return { left: tiles.slice(0, left), right: tiles.slice(left, left + PER_SIDE) };
}

function Rail({ side, tiles, us }: { side: "left" | "right"; tiles: AdTile[]; us: boolean }) {
  return (
    <div className={`gutter-ads gutter-ads-${side}`} data-ad="gutter">
      <p className="gutter-ad-label">Ad</p>
      <ul role="list" className="gutter-list">
        {tiles.map((t) => (
          <li key={t.id}>
            <a
              href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "gutter-tcg")}
              rel="sponsored nofollow noopener"
              target="_blank"
              className="group block"
              aria-label={`${t.name}, ${us ? money(t.cents, t.currency) : `US${money(t.cents, t.currency)}`}, on TCGplayer (sponsored)`}
            >
              <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image!} alt={t.name} width={160} height={213} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain opacity-90 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="mt-1 line-clamp-1 block text-[11px] leading-4 opacity-70">{t.name}</span>
              <span className="block text-xs font-semibold tabular-nums opacity-80">{us ? money(t.cents, t.currency) : `US${money(t.cents, t.currency)}`}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
