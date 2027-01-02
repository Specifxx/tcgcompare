"use client";
// A small region switch for the places a visitor reads prices: under a list page's title, on the quick view's price rows and above the footer
// (owner, 2027-01-02: "there should be some more small areas that helps the users switch regions in our websites").
// The same choice as the header's (ClientPrefs). One line, never a pop-up, and it says "Your region": a list's tiles can carry TCGplayer's US$ price.
// The list of regions is the site's own (MARKETS), so a region added or dropped there needs no change here.
import { MARKETS, MARKET_LABEL, type Market } from "@/lib/site-types";
import { track } from "@/lib/vault";
import { useMarket } from "./ClientPrefs";
import { Flag } from "./Flag";

/** The flag and name of the region in use, with the browser's own menu laid over them: 44px to a finger, 32px to the eye. */
export function RegionSelect({ place }: { place: string }) {
  const { market, setMarket } = useMarket();
  return (
    <label data-region-select={place} title="Change region" className="relative inline-flex h-8 max-w-full cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface px-2.5 text-xs font-semibold text-ink transition-colors focus-within:border-ink hover:border-ink/40">
      <Flag code={market} />
      {MARKET_LABEL[market]}
      <svg viewBox="0 0 20 20" className="h-3 w-3 text-muted" aria-hidden="true">
        <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <select
        aria-label="Change region"
        value={market}
        onChange={(e) => {
          const to = e.target.value as Market;
          track("region_switch", { from: market, to, place });
          setMarket(to);
        }}
        className="absolute inset-x-0 -inset-y-1.5 w-full cursor-pointer text-base opacity-0"
      >
        {MARKETS.map((m) => (
          <option key={m} value={m}>
            {MARKET_LABEL[m]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function RegionLine({ place = "list", className = "mt-3" }: { place?: string; className?: string }) {
  return (
    <div data-region-line={place} className={`flex min-h-8 items-center gap-2 text-sm text-muted ${className}`}>
      <span>Your region</span>
      <RegionSelect place={place} />
    </div>
  );
}
