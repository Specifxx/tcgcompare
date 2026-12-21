"use client";

import { track } from "@vercel/analytics";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { bxSeen } from "@/lib/bx";
import { watchAdPlacements } from "@/lib/ad-seen";

// The boxes and cases programme's counting (lib/bx-boot.ts, lib/ad-seen.ts; Rift Compare holds the reader): the holdout's visit
// once, and each page view's placement impressions (sampled 1 in 5). Two properties at most per event (Vercel Pro keeps two).
const send = (name: string, params: Record<string, string | number | boolean | undefined>) => {
  try {
    track(name, params as Record<string, string | number | boolean | null>);
  } catch {
    /* never in the page's way */
  }
};

// "Case available" chips (ProductTile.tsx, W7): a span inside the tile's link. Window capture runs before the quick view's
// document listener, so a chip click opens the case page, not the box's quick view.
function onChip(e: Event) {
  const el = (e.target as Element | null)?.closest?.("[data-case-chip]") as HTMLElement | null;
  if (!el) return;
  if (e instanceof KeyboardEvent && e.key !== "Enter") return;
  e.preventDefault();
  e.stopPropagation();
  const href = el.dataset.caseChip;
  if (!href || !href.startsWith("/")) return;
  send("case_chip", { from: location.pathname.split("/")[1] || "home" });
  location.assign(href);
}

export function BxTracker() {
  useEffect(() => {
    window.addEventListener("click", onChip, true);
    window.addEventListener("keydown", onChip, true);
    return () => {
      window.removeEventListener("click", onChip, true);
      window.removeEventListener("keydown", onChip, true);
    };
  }, []);
  const pathname = usePathname();
  useEffect(() => {
    bxSeen(send);
    return watchAdPlacements(send);
  }, [pathname]);
  return null;
}
