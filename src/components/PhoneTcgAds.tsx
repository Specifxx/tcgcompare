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
import { useMarket } from "./ClientPrefs";

export const PHONE_TCG_ON = true;
export const PHONE_TCG_MAX = 8;
/** = GutterAds GUTTER_MIN: the strip hands over to the rails at exactly their width (tests/phone-tcg-ads.test.ts). */
export const PHONE_TCG_UNTIL = 1440;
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

export function PhoneTcgAds({ page, allUrl }: { page: string; allUrl?: string }) {
  const tiles = phoneTcgTiles(useContext(Ctx));
  const [narrow, setNarrow] = useState<boolean | null>(null);
  const { market } = useMarket();
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return setNarrow(false);
    const mq = window.matchMedia(`(min-width: ${PHONE_TCG_UNTIL}px)`);
    const update = () => setNarrow(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  if (!PHONE_TCG_ON || tiles.length === 0 || narrow === false) return null;
  const box = "phone-tcg-ads min-[1440px]:hidden";
  if (narrow === null) return <div className={box} style={{ height: PHONE_TCG_H }} aria-hidden="true" />;
  const us = market === "US";
  const price = (t: AdTile) => (us ? money(t.cents, t.currency) : `US${money(t.cents, t.currency)}`);
  return (
    <aside data-ad="phone-tcg" aria-label="Ad: popular sealed on TCGplayer" className={`${box} flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface p-3`} style={{ height: PHONE_TCG_H }}>
      <div className="flex h-10 shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5">
            <span className="text-[10px] leading-3 text-muted">Ad</span>
            <span className="text-sm font-bold tracking-tight text-ink">Popular sealed on TCGplayer</span>
          </p>
          <p className="truncate text-[11px] text-muted">Most popular first · TCGplayer prices{us ? "" : " in US$"}</p>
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
