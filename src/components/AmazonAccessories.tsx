"use client";
// Card-care picks on the visitor's Amazon in the quick view (lib/amazon-accessories.ts, owner 2026-12-16). One compact row of
// chips, scrolling sideways on a phone; no price anywhere, a small "Ad" label and the Associates statement. Renders nothing
// outside the US, the UK and Canada. Every link goes through /go (tagged there, counted as buy_click from amazon-accessory-qv).
import { useMarket } from "./ClientPrefs";
import { goHref } from "@/lib/affiliate";
import { ACCESSORY_PICKS, ACCESSORY_PLACEMENT, accessorySearch, accessoryXmas, showsAccessories } from "@/lib/amazon-accessories";
import type { Market } from "@/lib/site-types";

export function AmazonAccessories({ productId, market: fixed, now, className = "" }: { productId: number; market?: Market; now?: number; className?: string }) {
  const ctx = useMarket();
  const market = fixed ?? ctx.market;
  if (!showsAccessories(market)) return null;
  const picks = ACCESSORY_PICKS.flatMap((p) => {
    const url = accessorySearch(market, p);
    return url ? [{ p, href: goHref({ url, source: "amazon", market }, productId, ACCESSORY_PLACEMENT) }] : [];
  });
  if (!picks.length) return null;
  const xmas = accessoryXmas(now);
  return (
    <aside aria-label={xmas ? "Stocking stuffers for collectors" : "Protect your pulls"} className={`rounded-xl border border-line px-4 py-3 ${className}`} data-amazon-accessories="quickview">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <p className="text-sm font-semibold text-ink">{xmas ? "Stocking stuffers for collectors" : "Opening it? Protect your pulls"}</p>
        <p className="text-xs text-muted">Sleeves, holders and binders on Amazon</p>
        <span className="ad-pill ml-auto">Ad</span>
      </div>
      <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {picks.map(({ p, href }) => (
          <li key={p.key} className="shrink-0">
            <a href={href} rel="sponsored nofollow noopener" target="_blank" className="inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-full border border-line px-3 text-sm text-ink hover:border-ink">
              {p.label} <span className="text-muted" aria-hidden>↗</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-[11px] text-muted">As an Amazon Associate we earn from qualifying purchases.</p>
    </aside>
  );
}
