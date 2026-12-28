"use client";
// The phone TCGplayer strip (owner, 2026-12-08: "TCGplayer earnings have dropped and I think it's because the ads aren't showing on
// mobile phone"). The side rails (GutterAds) need GUTTER_MIN px, so phones, tablets and small laptops saw no TCGplayer ad block at
// all once the in-page banners and the dock went off on 2026-12-03. Under GUTTER_MIN the InlineAds mount points (below the page's
// content: never under a hero, never above a price table or beside a buy button) show this instead:
//
//   • ONE TCGplayer block: SEALED products on TCGplayer, most popular first: the rails' own tiles (lib/card-ads.ts sealedRailAds, the
//     same list the layout hands GutterAds, passed down once by PhoneTcgProvider), up to PHONE_TCG_MAX, scrolling sideways.
//   • A small "Ad" label; rel sponsored through /go under `<page>-phone-tcg` (and `-phone-tcg-all`), so its clicks read on their own
//     (read 22 Dec: phone-tcg buy clicks per 1,000 narrow visitors).
//   • Not a pop-up, not fixed, never over the page, no prompt. The server sends an empty box of the block's height, hidden from
//     GUTTER_MIN up by CSS (no content: no SEO change), so nothing moves (CLS 0). TCGplayer only: no eBay, no Amazon.
//   • Shown to everyone, Premium members included (2026-12-02); never in the app (.capacitor-native).
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SITE } from "@/site.config";
import type { AdTile } from "@/lib/card-ads";
import { goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { usePathname } from "next/navigation";
import { tcgAdPrice, TCG_USD_NOTE } from "@/lib/ad-price";
import { useMarket } from "./ClientPrefs";
import { GUTTER_ADS_ON } from "./GutterAds";
import { CORE_QUIET } from "@/lib/core-quiet";

export const PHONE_TCG_ON = true;
export const PHONE_TCG_MAX = 8;
/** = GutterAds GUTTER_MIN: the strip hands over to the rails at exactly their width (tests/phone-tcg-ads.test.ts). */
export const PHONE_TCG_UNTIL = 1600;
/** The block's height: padding 24 + head 40 + gap 10 + tiles 168 + gap 6 + note 14. */
export const PHONE_TCG_H = 264;

const Ctx = createContext<AdTile[]>([]);

/** The layout passes the rails' sealed tiles once; the InlineAds mounts read them. */
export function PhoneTcgProvider({ tiles, children }: { tiles: AdTile[]; children: ReactNode }) {
  return <Ctx.Provider value={tiles}>{children}</Ctx.Provider>;
}

/** The strip's tiles: the rails' order kept (most popular first), with a photo, up to PHONE_TCG_MAX; none under two. Pure. */
export function phoneTcgTiles(tiles: AdTile[]): AdTile[] {
  const t = tiles.filter((x) => x.image).slice(0, PHONE_TCG_MAX);
  return t.length >= 2 ? t : [];
}

/** Whose page a mount is on (owner, 2026-12-27: "smarter ad placements"): that set's own products lead, the popular ones fill the row up, and
 *  the headline names the set once ABOUT_MIN of the tiles really are from it. `skip`: the product the page is already about. */
export type AdAbout = { id: number; name: string; skip?: number };
export const ABOUT_MIN = 3;
export function aboutTiles(popular: AdTile[], own: AdTile[] = [], about?: AdAbout | null): AdTile[] {
  if (!about) return popular;
  const lead = own.filter((t) => t.setId === about.id);
  return [...lead, ...popular.filter((t) => !lead.some((x) => x.id === t.id))].filter((t) => t.id !== about.skip);
}
export function phoneTcgHeadline(tiles: AdTile[], about?: AdAbout | null): string {
  return about && tiles.filter((t) => t.setId === about.id).length >= ABOUT_MIN ? about.name : "Popular sealed";
}

/** Hidden only where another TCGplayer block really shows. The rails and the phone top strip went off on 21 Dec 2026 but this one still gave
 *  way to both, so phones and wide windows had no in-page ad at all (found 2026-12-27). Literals, so Tailwind's scanner sees the classes. */
export const phoneTcgHide = (): string => [PHONE_TOP_ON && !CORE_QUIET ? "max-md:hidden" : "", GUTTER_ADS_ON ? "min-[1600px]:hidden" : ""].filter(Boolean).join(" ");

export function PhoneTcgAds({ page, allUrl, own, about, className = "" }: { page: string; allUrl?: string; own?: AdTile[]; about?: AdAbout | null; className?: string }) {
  const tiles = phoneTcgTiles(aboutTiles(useContext(Ctx), own, about));
  const headline = phoneTcgHeadline(tiles, about);
  const [narrow, setNarrow] = useState<boolean | null>(null);
  const { market } = useMarket();
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return setNarrow(false);
    const mq = window.matchMedia(`(min-width: ${PHONE_TCG_UNTIL}px)`);
    const update = () => setNarrow(!GUTTER_ADS_ON || !mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  if (!PHONE_TCG_ON || tiles.length === 0 || narrow === false) return null;
  const box = `phone-tcg-ads ${phoneTcgHide()} ${className}`;
  if (narrow === null) return <div className={box} style={{ height: PHONE_TCG_H }} aria-hidden="true" />;
  const us = market === "US";
  const price = (t: AdTile) => tcgAdPrice(t.cents, market);
  return (
    <aside data-ad="phone-tcg" aria-label={`Ad: ${headline} on TCGplayer`} className={`${box} flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface p-3`} style={{ height: PHONE_TCG_H }}>
      <div className="flex h-10 shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5">
            <span className="text-[10px] leading-3 text-muted">Ad</span>
            <span className="min-w-0 truncate text-sm font-bold tracking-tight text-ink">{headline} on TCGplayer</span>
          </p>
          <p className="truncate text-[11px] text-muted">{headline === "Popular sealed" ? "Most popular first" : "This set first"} · TCGplayer{us ? " prices" : " · prices in US$"}</p>
        </div>
        {allUrl && (
          <a href={goHref({ url: allUrl, source: "tcgplayer", market: "US" }, undefined, `${page}-phone-tcg-all`)} rel="sponsored nofollow noopener" target="_blank" className="shrink-0 whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink/40">
            Browse →
          </a>
        )}
      </div>
      <ul role="list" className="mt-2.5 flex h-[168px] shrink-0 snap-x gap-3 overflow-x-auto overflow-y-hidden">
        {tiles.map((t, i) => (
          <li key={t.id} className="w-[112px] shrink-0 snap-start">
            <a href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${page}-phone-tcg`)} rel="sponsored nofollow noopener" target="_blank" className="group flex h-full flex-col" aria-label={`${t.name}, ${price(t)}, on TCGplayer (sponsored)`}>
              <span className="relative block h-[104px] w-full overflow-hidden rounded-md bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image!} alt={t.name} width={112} height={104} loading={i < 3 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain" />
              </span>
              <span className="mt-1 line-clamp-2 block h-8 text-[11px] font-semibold leading-4 text-ink">{t.name}</span>
              <span className="num block h-[18px] truncate text-sm font-bold leading-[18px] text-ink">{price(t)}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-auto h-3.5 truncate text-[10px] leading-[14px] text-muted">Ad: {SITE.name} may earn a commission from TCGplayer purchases.</p>
    </aside>
  );
}

// The phone top strip (owner, 2026-12-10: "Mobile phone ads for our websites must be near the top … not near the bottom … should appear
// without having to scroll"). Below md the strip above sat under each page's content, so a phone saw it only after scrolling past
// everything. The layout now puts this compact row at the top of every page, directly under the header and the game bar:
//
//   • The same picks (the rails' sealed tiles, most popular first, up to PHONE_TCG_MAX), each a small photo, name and price, scrolling
//     sideways; 116px tall, so the page's own heading still starts in the first screen.
//   • Small "Ad" label; rel sponsored through /go under `<page>-phone-tcg-top` (and `-phone-tcg-top-all`), read on their own.
//   • Not a pop-up, not fixed, no prompt, TCGplayer only. Known on the server (the layout's tiles), so the server HTML holds an empty box
//     of its exact height, hidden from md up by CSS (CLS 0, no content: no SEO change). Never in the app (.capacitor-native).
/** OFF for good (owner, 2026-12-21: "The top banner ad … adds nothing … we probably should just get rid of it completely"; a visitor's
 *  phone showed a search bar and 21 things to tap before any product). Not moved either: phones keep the price rows' paid links. */
export const PHONE_TOP_ON = false;
/** The strip's height: padding 16 + head 20 + gap 6 + row 74. */
export const PHONE_TOP_H = 116;

/** The /go tag's page part: the path's first segment ("home" for /). Pure. */
export function topPage(path: string): string {
  const first = path.split("/")[1] || "";
  return first ? first.replace(/[^a-z0-9-]/gi, "").slice(0, 32) || "page" : "home";
}

export function PhoneTopAd({ allUrl }: { allUrl?: string }) {
  const tiles = phoneTcgTiles(useContext(Ctx));
  const path = usePathname() || "/";
  const [phone, setPhone] = useState<boolean | null>(null);
  const { market } = useMarket();
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return setPhone(false);
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  // Never on /premium (owner, 2026-12-11: the plan, its price and the price-rise note are "at the very top so people can see it
  // without scrolling"): on a phone this strip pushed the plan card's price and button off the first screen.
  if (!PHONE_TOP_ON || !PHONE_TCG_ON || tiles.length === 0 || phone === false || /^\/premium(\/|$)/.test(path)) return null;
  const box = "phone-tcg-top mb-4 md:hidden";
  if (phone === null) return <div className={box} style={{ height: PHONE_TOP_H }} aria-hidden="true" />;
  const page = topPage(path);
  const us = market === "US";
  const price = (t: AdTile) => tcgAdPrice(t.cents, market);
  return (
    <aside data-ad="phone-tcg-top" aria-label="Ad: popular sealed on TCGplayer" className={`${box} flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface p-2`} style={{ height: PHONE_TOP_H }}>
      <div className="flex h-5 shrink-0 items-center gap-1.5">
        <span className="text-[10px] leading-3 text-muted">Ad</span>
        <span className="min-w-0 flex-1 truncate text-xs font-bold tracking-tight text-ink">
          Popular sealed on TCGplayer{us ? null : <span className="font-normal text-muted"> · in US$</span>}
        </span>
        {allUrl && (
          <a href={goHref({ url: allUrl, source: "tcgplayer", market: "US" }, undefined, `${page}-phone-tcg-top-all`)} rel="sponsored nofollow noopener" target="_blank" className="shrink-0 whitespace-nowrap text-xs font-semibold text-ink hover:underline">
            Browse →
          </a>
        )}
      </div>
      <ul role="list" className="mt-1.5 flex h-[74px] shrink-0 snap-x gap-2 overflow-x-auto overflow-y-hidden">
        {tiles.map((t, i) => (
          <li key={t.id} className="w-[188px] shrink-0 snap-start">
            <a href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${page}-phone-tcg-top`)} rel="sponsored nofollow noopener" target="_blank" className="group flex h-full items-center gap-2 rounded-lg border border-line p-1.5 hover:border-ink/40" aria-label={`${t.name}, ${price(t)}, on TCGplayer (sponsored)`}>
              <span className="relative block h-[60px] w-[60px] shrink-0 overflow-hidden rounded-md bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image!} alt={t.name} width={60} height={60} loading={i < 2 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="line-clamp-2 text-[11px] font-semibold leading-4 text-ink">{t.name}</span>
                <span className="num mt-0.5 truncate text-sm font-bold text-ink">{price(t)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
