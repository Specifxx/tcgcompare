"use client";
// eBay's and TCGplayer's listings, taking turns with eBay first (owner, 2026-12-30: "get more eBay ads more attention"), right under a
// page's title (owner, 2026-12-30: "Why are the TCGPlayer ads listings at the bottom of every page. They
// should be higher up or on the sides"). From GUTTER_MIN up they stand down both sides (GutterAds); at every narrower width, phones,
// tablets and small laptops, this one compact strip leads the page, and that page has no second block below its content.
// Never above the title: the banner there went for good on 21 December.
//
//   • The rails' own sealed picks (PhoneTcgProvider: most popular first), or the page's own set first where it hands them over.
//   • Small "Ad" label, rel sponsored through /go under `<page>-title-ebay` and `<page>-phone-tcg-top`. TCGplayer's prices in US$; eBay's
//     only from a listing the import read in the last 26 hours, else a search with no price (lib/ebay-turn.ts). Not a pop-up, never pinned.
//   • Browser only: the server HTML holds an empty box of its exact height, hidden from GUTTER_MIN by CSS, so nothing moves (CLS 0) and no
//     crawler reads an ad. Never in the app (.capacitor-native).
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { goHref } from "@/lib/affiliate";
import { tcgAdPrice } from "@/lib/ad-price";
import type { AdTile } from "@/lib/card-ads";
import { CORE_QUIET } from "@/lib/core-quiet";
import { dealPairs } from "@/lib/ebay-turn";
import { useMarket } from "./ClientPrefs";
import { GUTTER_ADS_ON } from "./GutterAds";
import { CaseTag } from "./CaseTag";
import { ebayTurnLink } from "./ebay-turn-link";
import { aboutTiles, phoneTcgHeadline, phoneTcgTiles, usePhoneTcgTiles, useTellRails, type AdAbout } from "./PhoneTcgAds";

/** The off switch. */
export const TITLE_ADS_ON: boolean = true;
/** Padding 16 + head 20 + gap 6 + tiles 120. */
export const TITLE_ADS_H = 162;
/** Hidden where the rails show, and only while they do. A literal, so Tailwind's scanner sees the class; tests pin it to GUTTER_MIN. */
export const titleAdsHide = (): string => (GUTTER_ADS_ON ? "min-[1600px]:hidden" : "");

/** The /go tag's page part: the path's first segment ("home" for /). Pure. */
export function topPage(path: string): string {
  const first = path.split("/")[1] || "";
  return first ? first.replace(/[^a-z0-9-]/gi, "").slice(0, 32) || "page" : "home";
}

export function TitleAds({ own, about, className = "mt-5" }: { own?: AdTile[]; about?: AdAbout | null; className?: string }) {
  const tiles = phoneTcgTiles(aboutTiles(usePhoneTcgTiles(), own, about));
  useTellRails(own, about);
  const page = topPage(usePathname() || "/");
  const { market } = useMarket();
  const [state, setState] = useState<"wait" | "on" | "off">("wait");
  useEffect(() => setState(document.documentElement.matches(".capacitor-native") ? "off" : "on"), []);
  if (!TITLE_ADS_ON || CORE_QUIET || tiles.length === 0 || state === "off") return null;
  const box = `${titleAdsHide()} ${className}`;
  if (state === "wait") return <div data-title-ads aria-hidden="true" className={box} style={{ height: TITLE_ADS_H }} />;
  const headline = phoneTcgHeadline(tiles, about);
  const now = Date.now();
  // eBay and TCGplayer take turns, eBay first (owner, 2026-12-30: "get more eBay ads more attention"): one product, one shop.
  const items = dealPairs(tiles, market, now).map((t, i) =>
    i % 2 === 0
      ? { t, shop: "eBay", ...ebayTurnLink(t, market, now, `${page}-title-ebay`) }
      : { t, shop: "TCGplayer", price: tcgAdPrice(t.cents, market), href: goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${page}-phone-tcg-top`) },
  );
  return (
    <aside data-title-ads data-ad="phone-tcg-top" aria-label={`Ad: ${headline} on eBay and TCGplayer`} className={`${box} flex min-w-0 max-w-full flex-col overflow-hidden rounded-xl border border-line bg-surface p-2`} style={{ height: TITLE_ADS_H }}>
      <div className="flex h-5 shrink-0 items-center gap-1.5">
        <span className="text-[10px] leading-3 text-muted">Ad</span>
        <span className="min-w-0 flex-1 truncate text-xs font-bold tracking-tight text-ink">
          {headline} on eBay and TCGplayer
        </span>
      </div>
      <ul role="list" className="mt-1.5 flex h-[120px] shrink-0 snap-x gap-2 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
        {items.map(({ t, shop, price, href }, i) => (
          <li key={t.id} className="w-[84px] shrink-0 snap-start sm:w-auto sm:min-w-[84px] sm:flex-1">
            <a href={href} rel="sponsored nofollow noopener" target="_blank" className="group flex h-full flex-col rounded-lg border border-line p-1 hover:border-ink/40" aria-label={`${t.name}${price ? `, ${price}` : ""}, on ${shop} (sponsored)`}>
              <span className="relative block h-[58px] w-full shrink-0 overflow-hidden rounded-md bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image!} alt={t.name} width={76} height={58} loading={i < 3 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
                <CaseTag name={t.name} />
              </span>
              <span className="mt-1 block h-[14px] truncate text-[10px] font-semibold leading-[14px] text-ink">{t.name}</span>
              <span className="num block h-4 truncate text-xs font-bold leading-4 text-ink">{price ?? "See price"}</span>
              <span className={`mt-0.5 block h-[14px] shrink-0 truncate rounded-sm text-center text-[10px] font-bold leading-[14px] ${shop === "eBay" ? "bg-[#0064d2] text-white" : "border border-line text-ink"}`}>{shop}</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
