"use client";

import type { ReactNode } from "react";
import type { Market } from "@/lib/site-types";
import { useMarket } from "./ClientPrefs";

/**
 * One of several server-rendered blocks, the one for the visitor's market (the home page is cached for everyone). The server's HTML holds
 * the US one; a market with no block shows nothing rather than another market's prices under its name.
 */
export function MarketSlot({ slots }: { slots: Partial<Record<Market, ReactNode>> }) {
  const { market } = useMarket();
  return <>{slots[market] ?? null}</>;
}
