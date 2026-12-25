"use client";

import { useMarket } from "@/components/ClientPrefs";
import type { ToolId, ToolView } from "@/lib/gold-tools";
import { PremiumPeek } from "./PremiumPeek";

export type PeekViews = { id: ToolId; view: ToolView }[];

/** The visitor's own market out of the one cached page; nothing where a market has no prepared file. */
export function PeekSwitch({ markets }: { markets: Record<string, PeekViews> }) {
  const { market } = useMarket();
  const views = markets[market];
  return views ? <PremiumPeek key={market} views={views} region={market} /> : null;
}
