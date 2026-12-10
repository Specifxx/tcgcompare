// A TCGplayer price on an ad tile (side rails, phone strips, inline block, dock, the card page's strip) in the visitor's own currency
// (owner, 2026-12-10: "the TCG banner ad prices are in usd but must change [with the] region switch"). TCGplayer sells in US$, so
// outside the US the figure is converted at the day's rate the import keeps (meta.json `fx`, frankfurter.dev; handed down by the
// layout through PrefsProvider), marked "≈" and never a quote; the block's note says so. With no rate for the currency the tile keeps
// the real US$ price, labelled "US$". An ad only: nothing sorts, ranks or claims "cheapest" by it.
import { money } from "./format";
import { CURRENCY, type Market } from "./site-types";

export function tcgAdPrice(usdCents: number, market: Market, fx: Record<string, number> | undefined): string {
  if (market === "US") return money(usdCents, "USD");
  const cur = CURRENCY[market];
  const rate = cur ? fx?.[cur] : undefined;
  if (!cur || !rate || !(rate > 0)) return `US${money(usdCents, "USD")}`;
  return `\u2248${money(Math.round(usdCents * rate), cur)}`;
}

export const TCG_FX_NOTE = "TCGplayer prices \u2248 converted from US$.";
