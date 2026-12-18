"use client";
// Counts a visit a shared link brought (lib/share.ts): one Vercel event,
// share_visit { medium }, once per browser tab, when the address carries
// utm_source=share. Nothing is stored about the visitor; the growth report
// reads the totals per site from the Web Analytics API.
import { useEffect } from "react";
import { track } from "@vercel/analytics";

export function ShareArrival() {
  useEffect(() => {
    try {
      const q = new URLSearchParams(location.search);
      // A wrapped shared link (lib/link-wrap.ts, /l/...): remember where it was shared for this tab, so the buy links add w=<surface>
      // (BuyClickTracker) and the network's sub id carries it to orders. The visit itself is counted by /l (wrap_visit).
      if (q.get("utm_source") === "wrap") sessionStorage.setItem("wrap_s", (q.get("utm_medium") || "other").slice(0, 12));
      if (q.get("utm_source") !== "share" || sessionStorage.getItem("share_visit")) return;
      sessionStorage.setItem("share_visit", "1");
      track("share_visit", { medium: (q.get("utm_medium") || "page").slice(0, 20) });
    } catch {}
  }, []);
  return null;
}
