import { MARKETS, type Market } from "./site-types";

// Whose prices a visitor sees first. Pages are cached for everyone, so it is worked out in the browser: by components/ClientPrefs.tsx once
// the page has loaded, and by MARKET_SCRIPT while it is still being read, for a page that puts the visitor's own country on top
// (components/YourCountryFirst.tsx). Two copies of one rule: tests/visitor-market.test.ts holds them together.

/** The first zone that fits names the market; any other is shown the US. */
const ZONES: readonly (readonly [zone: string, market: Market])[] = [
  ["^Europe/London", "UK"],
  ["^Australia/", "AU"],
  ["^Asia/Singapore$", "SG"],
  ["^America/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns)", "CA"],
  ["^Europe/", "EU"],
];

const known = (v: string | null | undefined): Market | null => (MARKETS.includes(v as Market) ? (v as Market) : null);

/**
 * The region a link names (?m=UK; Reddit feedback 2026-12-21: a link posted with UK prices opened in US dollars), for this visit only and
 * never written over the visitor's own choice; else that choice; else the time zone's.
 */
export function visitorMarket(): Market {
  try {
    const chosen = known(new URLSearchParams(window.location.search).get("m")?.toUpperCase()) ?? known(localStorage.getItem("market"));
    if (chosen) return chosen;
  } catch {}
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return ZONES.find(([z]) => new RegExp(z).test(zone))?.[1] ?? "US";
  } catch {
    return "US";
  }
}

/** The same rule for an inline script: it writes the market on the element the script stands in, before anything under it is drawn. */
export const MARKET_SCRIPT = `(function(){var M=${JSON.stringify(MARKETS)},Z=${JSON.stringify(ZONES)},m="",z="",i;function k(v){return M.indexOf(v)<0?"":v}try{m=k((new URLSearchParams(location.search).get("m")||"").toUpperCase())||k(localStorage.getItem("market"))}catch(e){}try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||""}catch(e){}for(i=0;!m&&i<Z.length;i++)if(new RegExp(Z[i][0]).test(z))m=Z[i][1];document.currentScript.parentNode.setAttribute("data-market",m||"US")})()`;

/** On a country's own part of a page inside YourCountryFirst: it stands first for that country's visitors. Whole class names, or Tailwind does not write them. */
export const FIRST_IN: Record<Market, string> = {
  US: "group-data-[market=US]/countries:order-first",
  UK: "group-data-[market=UK]/countries:order-first",
  CA: "group-data-[market=CA]/countries:order-first",
  AU: "group-data-[market=AU]/countries:order-first",
  EU: "group-data-[market=EU]/countries:order-first",
  SG: "group-data-[market=SG]/countries:order-first",
};
