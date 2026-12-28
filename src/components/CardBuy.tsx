"use client";
// The product page's two live lines: what the product costs today in the visitor's market, and when that was read.
import { useEffect, useState } from "react";
import { ago, money } from "@/lib/format";
import { deliveredTotalOf, priceRows } from "@/lib/price-rows";
import { MARKET_LABEL, type Offer } from "@/lib/site-types";
import { useMarket } from "./ClientPrefs";
import { sourceName } from "./PriceTable";

/**
 * The best price today in the visitor's market, as the first of the page's numbers. It reads lib/price-rows.ts, the table's own order, so it
 * can never disagree with the table's Best price row. Words only: the buttons are the table's, right under it.
 */
export function BestNow({ offers }: { offers: Offer[] }) {
  const { market } = useMarket();
  const best = priceRows(offers, market).cheapest;
  const total = best ? deliveredTotalOf(best) : null;
  return (
    <div data-best-now="">
      <dt>{best?.preorder ? "Best pre-order price" : "Best price now"}</dt>
      <dd className="pp-num is-best">{best ? money(total ?? best.cents, best.currency) : "None in stock"}</dd>
      <dd className="pp-num-note">
        {best ? `${sourceName(best)} · ${total == null ? "before shipping" : best.shippingCents === 0 ? "free shipping" : "shipping included"}` : `No store has it in ${MARKET_LABEL[market]} today`}
      </dd>
    </div>
  );
}

/** "Prices checked 5 hours ago": relative in the browser, because the page
 *  around it is cached for hours; the exact time is in the tooltip. */
export function CheckedAgo({ at }: { at: string | null | undefined }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(ago(at)), [at]);
  if (!at) return null;
  return (
    <span className="text-xs text-muted" title={new Date(at).toUTCString()} suppressHydrationWarning>
      Prices checked {text ?? new Date(at).toISOString().slice(0, 10)}
    </span>
  );
}
