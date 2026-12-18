"use client";
// Vercel Web Analytics custom event for every outbound buy click. Every buy
// link on the site goes through /go?u=…&s=<retailer>&m=<market>&p=<product>&from=<page>,
// so one delegated listener covers the price rows, eBay Picks, deals, guides
// and pre-orders without touching each component. Event: "buy_click" with
// retailer, market, product, page, plus the destination host. It sits next to
// the server-side ClickEvent row /go writes (admin dashboard); the Vercel
// event is the one visible in Vercel → Analytics → Events.
import { useEffect } from "react";
import { track } from "@vercel/analytics";
import { SITE } from "@/site.config";
import { isPaidSource } from "@/lib/affiliate";
import { cartArmNow } from "@/lib/cart-list";
import { dockArmNow } from "@/lib/dock-arm";
import { adLookNow } from "@/lib/ad-look";
import { xpBuy } from "@/lib/xp";

const NAMES: Record<string, string> = {
  tcgplayer: "TCGplayer",
  ebay: "eBay",
  amazon: "Amazon",
  ...Object.fromEntries(SITE.stores.map((s) => [s.key, s.name])),
};

export function BuyClickTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='/go?']") as HTMLAnchorElement | null;
      if (!a) return;
      try {
        const link = new URL(a.href, location.origin);
        // A visit a wrapped shared link brought (ShareArrival): the click carries its surface to /go's sub id, once, before the browser follows it.
        const wrap = sessionStorage.getItem("wrap_s");
        if (wrap && !link.searchParams.has("w")) {
          link.searchParams.set("w", wrap);
          a.href = link.pathname + link.search;
        }
        const q = link.searchParams;
        const source = q.get("s") ?? "unknown";
        let host = "";
        try {
          host = new URL(q.get("u") ?? "").hostname.replace(/^www\./, "");
        } catch {}
        track("buy_click", { dock_arm: dockArmNow(), ad_look: adLookNow(), cart_arm: cartArmNow(),
          retailer: NAMES[source] ?? source,
          retailer_key: source,
          market: q.get("m") ?? "US",
          product: q.get("p") ?? "",
          page: q.get("from") ?? location.pathname,
          host,
          link_type: q.get("c") === "1" ? "checkout" : "product",
          // Click log (DECISIONS.md, 2026-11-17): paid (eBay, TCGplayer, Amazon) or a store, the row's position, and its item-price gap (%) to the cheapest in-stock store. The visitor's country is added server-side by /go ("buy_click_geo").
          paid: isPaidSource(source),
          nudge_arm: (() => { try { return localStorage.getItem("rn-arm") ?? ""; } catch { return ""; } })(),
          leave_arm: (() => { try { return localStorage.getItem("ln-arm") ?? ""; } catch { return ""; } })(),
          ai_source: (window as unknown as { __aiSource?: string }).__aiSource ?? "",
          position: Number(q.get("r")) || 0,
          price_gap_pct: q.has("g") ? Number(q.get("g")) : -1,
        });
        // The test kit (lib/xp.ts): this click's goals for every test the visit saw.
        xpBuy(source, isPaidSource(source));
      } catch {}
    };
    // Capture phase + auxclick: middle-clicks and new-tab opens count too.
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);
  return null;
}
