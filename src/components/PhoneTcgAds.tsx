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
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { SITE } from "@/site.config";
import type { AdTile } from "@/lib/card-ads";
import { goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { tcgAdPrice, TCG_USD_NOTE } from "@/lib/ad-price";
import { useMarket } from "./ClientPrefs";
import { GUTTER_ADS_ON } from "./GutterAds";

export const PHONE_TCG_ON = true;
export const PHONE_TCG_MAX = 8;
/** = GutterAds GUTTER_MIN: the strip hands over to the rails at exactly their width (tests/phone-tcg-ads.test.ts). */
export const PHONE_TCG_UNTIL = 1600;
/** The block's height: padding 24 + head 40 + gap 10 + tiles 168 + gap 6 + note 14. */
export const PHONE_TCG_H = 264;

const Ctx = createContext<AdTile[]>([]);
/** What the page itself is about (its game or set), told by PageRailAds or TitleAds and read by the side rails, which the layout draws. */
const PageCtx = createContext<{ tiles: AdTile[] | null; set: (t: AdTile[] | null) => void }>({ tiles: null, set: () => {} });

/** The layout passes the rails' sealed tiles once; the InlineAds mounts read them. */
export function PhoneTcgProvider({ tiles, children }: { tiles: AdTile[]; children: ReactNode }) {
  const [page, set] = useState<AdTile[] | null>(null);
  const value = useMemo(() => ({ tiles: page, set }), [page]);
  return (
    <Ctx.Provider value={tiles}>
      <PageCtx.Provider value={value}>{children}</PageCtx.Provider>
    </Ctx.Provider>
  );
}

/** The rails' tiles on this page: the page's own game or set where it said so, else null. */
export const usePageRailTiles = (): AdTile[] | null => useContext(PageCtx).tiles;
/** Tells the rails what the page is about for as long as it is open. */
export function useTellRails(own?: AdTile[], about?: AdAbout | null): void {
  const { set } = useContext(PageCtx);
  const popular = useContext(Ctx);
  useEffect(() => {
    if (!own?.length || !about) return;
    set(aboutTiles(popular, own, about));
    return () => set(null);
    // The page's tiles never change while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);
}
/** For a page with no strip under its title (a product page): the rails alone. Draws nothing. */
export function PageRailAds({ own, about }: { own?: AdTile[]; about?: AdAbout | null }) {
  useTellRails(own, about);
  return null;
}

/** The rails' sealed tiles, for the strip under a page's title (TitleAds). */
export const usePhoneTcgTiles = (): AdTile[] => useContext(Ctx);

/** The strip's tiles: the rails' order kept (most popular first), with a photo, up to PHONE_TCG_MAX; none under two. Pure. */
export function phoneTcgTiles(tiles: AdTile[]): AdTile[] {
  const t = tiles.filter((x) => x.image).slice(0, PHONE_TCG_MAX);
  return t.length >= 2 ? t : [];
}

/** Whose page a mount is on (owner, 2026-12-27: "smarter ad placements"): that set's own products lead, the popular ones fill the row up, and
 *  the headline names the set when its first ABOUT_MIN tiles really are from it. `skip`: the product the page is already about. */
/** Owner, 2026-12-31 ("the popular games and Gundam"): a game's pages show that game. `line` and `game` name it; no `id`: the page is the game's. */
export type AdAbout = { id?: number; name: string; line?: string; game?: string; skip?: number };
export const ABOUT_MIN = 3;
export function aboutTiles(popular: AdTile[], own: AdTile[] = [], about?: AdAbout | null): AdTile[] {
  if (!about) return popular;
  const lead = own.filter((t) => (about.id != null && t.setId === about.id) || (about.line && t.line === about.line));
  return [...lead, ...popular.filter((t) => !lead.some((x) => x.id === t.id))].filter((t) => t.id !== about.skip);
}
export function phoneTcgHeadline(tiles: AdTile[], about?: AdAbout | null): string {
  if (about?.id != null && tiles.length >= ABOUT_MIN && tiles.slice(0, ABOUT_MIN).every((t) => t.setId === about.id)) return about.name;
  // Said only while every tile is that game's.
  if (about?.line && about.game && tiles.length >= ABOUT_MIN && tiles.every((t) => t.line === about.line)) return `${about.game} cases and boxes`;
  return tiles.some((t) => /\bcase\b/i.test(t.name)) ? "Sealed cases and boxes" : "Popular sealed";
}

/** Hidden only where another TCGplayer block really shows. The rails and the phone top strip went off on 21 Dec 2026 but this one still gave
 *  way to both, so phones and wide windows had no in-page ad at all (found 2026-12-27). Literals, so Tailwind's scanner sees the classes. */
export const phoneTcgHide = (): string => (GUTTER_ADS_ON ? "min-[1600px]:hidden" : "");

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
