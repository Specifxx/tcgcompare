"use client";
import type { ReactNode } from "react";
import { MARKET_SCRIPT } from "@/lib/visitor-market";
import { useMarket } from "./ClientPrefs";

/**
 * Countries' lists one under the other, the visitor's own on top (each part carries its FIRST_IN class). The page is the same file for
 * everyone and its words keep their order; only where a part stands changes. The script marks the country before the lists are drawn, so
 * nothing moves; `useMarket` keeps the mark right when the visitor picks another country or arrives from another page.
 */
export function YourCountryFirst({ className = "", children }: { className?: string; children: ReactNode }) {
  const { market } = useMarket();
  return (
    <div data-market={market} suppressHydrationWarning className={`group/countries flex flex-col ${className}`}>
      <script dangerouslySetInnerHTML={{ __html: MARKET_SCRIPT }} />
      {children}
    </div>
  );
}
