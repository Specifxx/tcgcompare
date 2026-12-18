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

export function BxTracker() {
  const pathname = usePathname();
  useEffect(() => {
    bxSeen(send);
    return watchAdPlacements(send);
  }, [pathname]);
  return null;
}
