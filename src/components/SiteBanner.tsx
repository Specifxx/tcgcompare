"use client";
// The banner row for every page that draws no ad block of its own (owner, 2026-12-02: "every single user must be able to see the
// ads", Premium and signed-in included): Premium, account, sign-in, collection, watches, giveaway, guides, About and the rest.
// Pages with their own block (OWN_AD_PREFIXES) keep it. Depends on the page, never on who is visiting: no session, no cookie.
import { usePathname } from "next/navigation";
import { AdBanners } from "./AdBanners";

/** Pages that mount their own InlineAds / AdBanners; the layout row would double them. */
export const OWN_AD_PREFIXES = ["/card", "/sets", "/sealed", "/games", "/compare-trading-card-game-prices"] as const;

export function hasOwnAds(path: string | null | undefined): boolean {
  const p = (path ?? "").split(/[?#]/)[0].toLowerCase() || "/";
  return p === "/" || OWN_AD_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));
}

export function SiteBanner({ ebayQuery, tcgplayerUrl }: { ebayQuery: string; tcgplayerUrl: string }) {
  if (hasOwnAds(usePathname())) return null;
  return <AdBanners ebayQuery={ebayQuery} tcgplayerUrl={tcgplayerUrl} page="site" className="mt-8" />;
}
