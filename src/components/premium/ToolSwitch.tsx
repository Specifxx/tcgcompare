"use client";

import { useMarket } from "@/components/ClientPrefs";
import { ToolPage } from "@/components/plans/ToolPage";
import { MARKET_LABEL, type Market } from "@/lib/site-types";
import type { ToolId, ToolView } from "@/lib/gold-tools";

/** One tool for the visitor's own market: the page is one cached copy carrying every market's first rows, the browser picks. */
export function ToolSwitch({ id, markets }: { id: ToolId; markets: Partial<Record<Market, { preview: ToolView; through: string }>> }) {
  const { market } = useMarket();
  const mine = markets[market];
  return <ToolPage key={`${id}-${market}`} id={id} market={market} marketLabel={MARKET_LABEL[market]} region={market} preview={mine?.preview ?? null} through={mine?.through ?? null} />;
}
