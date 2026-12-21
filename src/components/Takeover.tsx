"use client";
// The takeover test (owner, 2026-12-12; every rule and the off switches are in lib/takeover.ts, the why in DECISIONS.md). A
// full-screen pop-up of live eBay listings and TCGplayer listings picked for this visitor, TCGplayer-led (three TCGplayer tiles to one eBay, 18 Dec). Same code
// for every visitor and every crawler (no user-agent check: no cloaking). Never while typing, never over another dialog.
//
// Events (one Vercel event, `takeover`, every one carrying v; read in Vercel Web Analytics → Events → takeover, grouped by k):
//   k=shown {n, e, t, mine, page, first, nth}  it opened: tiles, eBay tiles, TCGplayer tiles, tailored tiles, page kind, first page, show no.
//   k=empty {page}                             due but fewer than MIN_TILES tiles: not shown
//   k=close {t, via, nth}                      closed: seconds-open bucket (5 | 6-10 | 11-30 | 31+), via x | esc | outside | keep
//   k=click {pos, src, from, cents, nth}       a tile: its place, its partner (ebay | tcgplayer), why it was picked, its price (US cents)
//   k=next  {}                                 a visitor who saw it went on to another page in the same visit (the harm read)
// Every tile is a /go link (from=takeover-ebay | takeover-tcg), so BuyClickTracker's buy_click and the EPN / Impact sub ids count it.
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { money } from "@/lib/format";
import { tcgAdPrice } from "@/lib/ad-price";
import { useMarket } from "./ClientPrefs";
import { visitorBusy, watchTyping } from "@/lib/visitor-busy";
import {
  CLOSE_LOCK_MS,
  MIN_TILES,
  NEXT_KEY,
  PAGES_KEY,
  SHOWN_KEY,
  STATE_KEY,
  TAKEOVER_VERSION,
  VIEWED_KEY,
  closeBucket,
  mergeTiles,
  nextOpenIn,
  pageKind,
  parseState,
  parseViewed,
  rememberViewed,
  takeoverOn,
  takeoverPathAllowed,
  takeoverQuery,
  type TakeoverTile,
} from "@/lib/takeover";
import { NoPopupsForPremium } from "@/components/premium/NoPopupsForPremium";
import { POPUP_UPSELL_TEXT, notePopupUpsellClick } from "@/lib/popup-upsell";
import { trackPremium } from "@/lib/premium-member";
import { DealsBubble, type BubbleTile } from "./DealsBubble";
import { PB1, bubbleDue, bubblePathAllowed, bubbleStore, countBubbleView, db1Id, db1Live, isPhoneWidth, pb1Live, type BubbleStore } from "@/lib/deals-bubble";
import { xpArm, xpSeen } from "@/lib/xp";
import { sealedTier } from "@/lib/sealed-rank";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import type { Market } from "@/lib/site-types";

function send(props: Record<string, string | number>): void {
  try {
    track("takeover", { ...props, v: TAKEOVER_VERSION });
  } catch {
    /* analytics never gets in the way */
  }
}

function session(key: string, value?: string): string | null {
  try {
    if (value !== undefined) sessionStorage.setItem(key, value);
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function viewedAfter(path: string): string[] {
  try {
    const next = rememberViewed(parseViewed(localStorage.getItem(VIEWED_KEY)), path);
    localStorage.setItem(VIEWED_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

/** Another dialog the visitor can SEE (the quick view, the phone menu, the cart drawer when open). Hidden ones do not count. */
function otherDialogOpen(): boolean {
  for (const el of document.querySelectorAll<HTMLElement>("dialog[open], [role='dialog'][aria-modal='true']")) {
    if (el.closest("[data-takeover]")) continue;
    const st = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (st.display !== "none" && st.visibility !== "hidden" && Number(st.opacity) > 0 && r.width > 0 && r.height > 0) return true;
  }
  return false;
}

async function loadTiles(url: string): Promise<TakeoverTile[]> {
  try {
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    if (!r.ok) return [];
    const j = (await r.json()) as { ebay?: TakeoverTile[]; tcg?: TakeoverTile[] };
    return mergeTiles(Array.isArray(j.ebay) ? j.ebay : [], Array.isArray(j.tcg) ? j.tcg : []);
  } catch {
    return [];
  }
}

function TakeoverShown() {
  const pathname = usePathname() ?? "/";
  const { market, fx } = useMarket();
  const [tiles, setTiles] = useState<TakeoverTile[]>([]);
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(CLOSE_LOCK_MS);
  const [closes, setCloses] = useState(0);
  const openedAt = useRef(0);
  const nthRef = useRef(1);
  const panel = useRef<HTMLDivElement>(null);
  const viewed = useRef<string[]>([]);

  // Count the visit's pages, remember viewed products, and send `next` once when a visitor who saw it opens another page.
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return;
    session(PAGES_KEY, String(Number(session(PAGES_KEY) ?? 0) + 1));
    viewed.current = viewedAfter(pathname);
    const shownOn = session(SHOWN_KEY);
    if (shownOn && shownOn !== "-" && shownOn !== pathname && !session(NEXT_KEY)) {
      session(NEXT_KEY, "1");
      send({ k: "next" });
    }
  }, [pathname]);

  useEffect(() => {
    if (open || !takeoverOn() || !takeoverPathAllowed(pathname)) return;
    if (document.documentElement.matches(".capacitor-native")) return; // never in the Android app
    const page = Number(session(PAGES_KEY) ?? 1);
    const wait = nextOpenIn(parseState(session(STATE_KEY)), page, Date.now());
    if (wait == null) return;
    watchTyping();
    let dead = false;
    let timer = 0;
    // Read the tiles ahead (CDN-cached, no eBay call), so it opens complete when it is due.
    const ready = loadTiles(takeoverQuery(pathname, viewed.current, market));
    const tryOpen = async () => {
      if (dead || !takeoverOn() || !takeoverPathAllowed(window.location.pathname)) return;
      if (visitorBusy() || otherDialogOpen() || document.visibilityState !== "visible") {
        timer = window.setTimeout(tryOpen, 1500);
        return;
      }
      const got = await ready;
      const st = parseState(session(STATE_KEY));
      if (dead || nextOpenIn(st, page, Date.now()) == null) return;
      if (got.length < MIN_TILES) {
        if (!session(SHOWN_KEY)) session(SHOWN_KEY, "-");
        send({ k: "empty", page: pageKind(pathname) });
        return;
      }
      const nth = st.shows + 1;
      session(STATE_KEY, JSON.stringify({ shows: nth, lastPage: page, closedAt: 0 }));
      if (!session(SHOWN_KEY) || session(SHOWN_KEY) === "-") session(SHOWN_KEY, pathname);
      // It takes the visit's one prompt slot, so the sign-in slide, rating card and nudges stand down this visit.
      session("ce_prompt_slot", "takeover");
      nthRef.current = nth;
      setTiles(got);
      openedAt.current = Date.now();
      setLeft(CLOSE_LOCK_MS);
      setOpen(true);
      send({
        k: "shown",
        n: got.length,
        e: got.filter((t) => t.src === "ebay").length,
        t: got.filter((t) => t.src === "tcgplayer").length,
        mine: got.filter((t) => t.from !== "hot").length,
        page: pageKind(pathname),
        first: page <= 1 ? 1 : 0,
        nth,
      });
    };
    timer = window.setTimeout(tryOpen, wait);
    return () => {
      dead = true;
      window.clearTimeout(timer);
    };
  }, [pathname, market, open, closes]);

  const close = useCallback((via: string) => {
    if (Date.now() - openedAt.current < CLOSE_LOCK_MS) return;
    send({ k: "close", t: closeBucket(Date.now() - openedAt.current), via, nth: nthRef.current });
    const st = parseState(session(STATE_KEY));
    session(STATE_KEY, JSON.stringify({ ...st, closedAt: Date.now() }));
    setOpen(false);
    setCloses((c) => c + 1);
  }, []);

  useEffect(() => {
    if (!open) return;
    const tick = window.setInterval(() => setLeft(Math.max(0, CLOSE_LOCK_MS - (Date.now() - openedAt.current))), 200);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close("esc");
      }
    };
    window.addEventListener("keydown", esc);
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const focusBefore = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => {
      window.clearInterval(tick);
      window.removeEventListener("keydown", esc);
      html.style.overflow = before;
      focusBefore?.focus?.();
    };
  }, [open, close]);

  if (!open) return null;
  const locked = left > 0;
  const secs = Math.ceil(left / 1000);
  const mine = tiles.some((t) => t.from !== "hot");
  const us = market === "US";
  const price = (t: TakeoverTile) =>
    t.src === "tcgplayer" ? tcgAdPrice(t.cents, market, fx) : !us && t.currency === "USD" ? `US${money(t.cents, "USD")}` : money(t.cents, t.currency);
  const onTile = (t: TakeoverTile, pos: number) => {
    send({ k: "click", pos: pos + 1, src: t.src, from: t.from, cents: t.cents, nth: nthRef.current });
    // Back from the partner's tab, they can leave at once.
    openedAt.current = Math.min(openedAt.current, Date.now() - CLOSE_LOCK_MS);
    setLeft(0);
  };

  return (
    <div
      data-takeover=""
      onClick={(e) => {
        if (e.target === e.currentTarget) close("outside");
      }}
      style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(9,9,11,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "max(10px, env(safe-area-inset-top)) 10px max(10px, env(safe-area-inset-bottom))" }}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="takeover-h"
        style={{ position: "relative", width: "100%", maxWidth: 1080, maxHeight: "100%", overflowY: "auto", background: "#fff", color: "#18181b", borderRadius: 18, border: "4px solid #2457e0", boxShadow: "0 24px 80px rgba(0,0,0,.55)", padding: "18px 16px 16px", outline: "none" }}
      >
        {/* The label and the close button stay on screen while the tiles scroll under them (a phone shows two of the four rows). */}
        <div style={{ position: "sticky", top: -18, zIndex: 1, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, margin: "-18px -16px 0", padding: "10px 10px 8px 16px", background: "#fff", borderRadius: "18px 18px 0 0" }}>
          <p style={{ display: "flex", alignItems: "center", gap: 8, margin: 0, minWidth: 0 }}>
            <span style={{ flex: "none", background: "#18181b", color: "#fff", borderRadius: 6, padding: "3px 9px", fontSize: 12, fontWeight: 900, letterSpacing: ".02em" }}>Ad · TCGplayer & eBay</span>
            <span style={{ color: "#71717a", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Paid links: we may earn a commission</span>
          </p>
          <button
            type="button"
            onClick={() => close("x")}
            disabled={locked}
            aria-label={locked ? `You can close this in ${secs} seconds` : "Close"}
            style={{ flex: "none", minWidth: 40, height: 40, padding: "0 12px", borderRadius: 999, border: "1px solid #e4e4e7", background: locked ? "#f4f4f5" : "#fff", color: locked ? "#71717a" : "#18181b", fontSize: 14, fontWeight: 700, cursor: locked ? "not-allowed" : "pointer", fontVariantNumeric: "tabular-nums" }}
          >
            {locked ? `Close in ${secs}` : "✕"}
          </button>
        </div>
        <h2 id="takeover-h" style={{ margin: "4px 0 2px", fontSize: "clamp(24px, 4.5vw, 34px)", lineHeight: 1.1, fontWeight: 900, letterSpacing: "-.01em" }}>
          {mine ? "🔥 Picked for you on TCGplayer and eBay" : "🔥 Hot sealed on TCGplayer and eBay right now"}
        </h2>
        <p style={{ margin: 0, color: "#52525b", fontSize: 13.5 }}>
          Live listings from today&apos;s check. TCGplayer prices are its market price{us ? "" : ", ≈ converted from US$"}; eBay prices are the listing&apos;s own. Prices can change.
        </p>
        <div className="tko-grid">
          {tiles.map((t, i) => (
            <a key={t.key} href={t.href} target="_blank" rel="sponsored nofollow noopener" data-retailer={t.src === "ebay" ? "ebay_takeover" : "tcgplayer_takeover"} onClick={() => onTile(t, i)}>
              <span className={t.src === "ebay" ? "tko-badge tko-ebay" : "tko-badge tko-tcg"}>{t.src === "ebay" ? (us ? "eBay" : "eBay US") : "TCGplayer"}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.image} alt={t.name} width={200} height={200} loading="eager" />
              <b>{t.name}</b>
              <span className="tko-price">{price(t)}</span>
              <span className="tko-cta">{t.src === "ebay" ? "View on eBay" : "View on TCGplayer"}</span>
            </a>
          ))}
        </div>
        <button
          type="button"
          onClick={() => close("keep")}
          disabled={locked}
          style={{ display: "block", margin: "4px auto 0", padding: "10px 18px", borderRadius: 999, border: 0, background: "transparent", color: locked ? "#a1a1aa" : "#1d4ed8", fontSize: 14, fontWeight: 600, cursor: locked ? "not-allowed" : "pointer" }}
        >
          {locked ? `Keep browsing TCG Prices in ${secs}…` : "No thanks, keep browsing TCG Prices"}
        </button>
        {/* The Premium line (owner, 2026-12-17; lib/popup-upsell.ts): small, under the close control, a plain link to /premium. */}
        <p style={{ margin: "6px 0 0", textAlign: "center", fontSize: 12, lineHeight: 1.35 }}>
          <a
            href="/premium"
            data-popup-upsell
            onClick={() => {
              notePopupUpsellClick("mixed");
              trackPremium("premium_cta", { surface: "popup-upsell" });
            }}
            style={{ color: "#3f3f46", fontWeight: 600, textDecoration: "underline", textDecorationColor: "#d4d4d8", textUnderlineOffset: 2 }}
          >
            <span aria-hidden style={{ color: "#b7791f" }}>
              ★{" "}
            </span>
            {POPUP_UPSELL_TEXT}
          </a>
        </p>
        <style>{`.tko-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0 10px}@media(min-width:768px){.tko-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}.tko-grid a{position:relative;display:flex;flex-direction:column;gap:4px;border:2px solid #e4e4e7;border-radius:14px;padding:10px;color:#18181b;text-decoration:none;min-width:0;background:#fff}.tko-grid a:hover{border-color:#2457e0;box-shadow:0 4px 16px rgba(36,87,224,.15)}.tko-grid img{width:100%;aspect-ratio:1/1;height:auto;object-fit:contain;border-radius:10px;background:#f8fafc}.tko-grid b{font-size:13px;line-height:1.3;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:34px}.tko-badge{position:absolute;top:14px;left:14px;z-index:1;border-radius:6px;padding:2px 7px;font-size:11px;font-weight:800;color:#fff}.tko-ebay{background:#e53238}.tko-tcg{background:#2457e0}.tko-price{font-size:21px;font-weight:900;color:#b91c1c;font-family:"IBM Plex Mono",ui-monospace,monospace}.tko-cta{margin-top:6px;text-align:center;background:#2457e0;color:#fff;border-radius:999px;padding:10px 6px;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(min-width:768px){.tko-cta{font-size:15px}}`}</style>
      </div>
    </div>
  );
}

/** TCGplayer's tiles from the takeover's own route (CDN-cached), cases first, then boxes, each in the route's order; /go links re-tagged bubble-tcg. */
async function bubbleTiles(url: string, market: Market, fx: Record<string, number> | undefined, store: BubbleStore = "tcgplayer"): Promise<BubbleTile[]> {
  try {
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    if (!r.ok) return [];
    const j = (await r.json()) as { tcg?: TakeoverTile[] };
    const tcg = (Array.isArray(j.tcg) ? j.tcg : []).filter((t) => t.src === "tcgplayer");
    return tcg
      .map((t, i) => ({ t, i, tier: sealedTier(t.name) }))
      .sort((a, b) => a.tier - b.tier || a.i - b.i)
      .map(({ t }) => ({
        key: t.key,
        // eBay half (owner, 2026-12-21: "Yes, 50/50 eBay and TCGplayer"): the same sealed product, a tagged eBay search through /go
        // (EPN customid tcgprices-<mkt>-bubble-ebay-…), no eBay price of ours.
        href: store === "ebay" ? goHref({ url: ebaySearchUrl(t.name, ebayMarketFor(market)), source: "ebay", market: ebayMarketFor(market) }, productIdOf(t.key), "bubble-ebay") : t.href.replace("from=takeover-tcg", "from=bubble-tcg"),
        image: t.image || null,
        name: t.name,
        price: store === "ebay" ? null : tcgAdPrice(t.cents, market, fx),
      }));
  } catch {
    return [];
  }
}

/** eBay's own sites: US, UK, Australia, Canada; the other markets search eBay US. Pure. */
function ebayMarketFor(market: Market): "US" | "UK" | "AU" | "CA" {
  return market === "UK" || market === "AU" || market === "CA" ? market : "US";
}
/** A TCGplayer tile's key is `t<product id>`. */
function productIdOf(key: string): number | undefined {
  const n = Number(key.replace(/^t/, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

const BUBBLE_ALL = goHref({ url: "https://www.tcgplayer.com/search/all/product?view=grid", source: "tcgplayer", market: "US" }, undefined, "bubble-tcg-all");

/**
 * pb1 (lib/deals-bubble.ts, lib/xp.ts pb1; owner, 2026-12-19): on a phone, the browsers in arm "bubble" get the deals bubble INSTEAD
 * of the pop-up; arm "popup" (the control) and desktop are exactly as before. TCG Prices' takeover has no holdout. The visit's pages
 * are counted for both arms here: the exposure is its 2nd page, `deep` its 3rd. Events: `bubble` {k, v}.
 *
 * db1 (lib/deals-bubble.ts, lib/xp.ts db1p/db1d; owner, 2026-12-21): while NO takeover runs, the bubble on its own, phones and desktop,
 * against nothing: arm "bubble" gets it from the visit's 2nd page, arm "hold" (the control) gets nothing. A coin per device (db1p under
 * 768px, db1d from 768px), so the two read apart. Both arms count the visit's pages; outside the app only.
 */
function TakeoverOrBubble() {
  const pathname = usePathname() ?? "/";
  const { market, fx } = useMarket();
  const [mode, setMode] = useState<"kit" | "bubble" | null>(null);
  const [view, setView] = useState(0);
  const [phoneTest, setPhoneTest] = useState(false);
  const [db1, setDb1] = useState<string | null>(null);
  const [store, setStore] = useState<BubbleStore>("tcgplayer");

  useEffect(() => {
    const now = Date.now();
    if (!takeoverOn(now)) {
      if (!db1Live(now) || document.documentElement.matches(".capacitor-native")) return setMode("kit");
      const id = db1Id(window.innerWidth);
      const arm = xpArm(id, now);
      if (!arm) return setMode("kit");
      setDb1(id);
      setPhoneTest(true);
      // Which store fills the bubble: half eBay, half TCGplayer (owner, 2026-12-21), drawn only for a browser that gets one.
      if (arm === "bubble") setStore(bubbleStore());
      setMode(arm === "bubble" ? "bubble" : "kit");
      return;
    }
    if (!takeoverOn() || !pb1Live(now) || !isPhoneWidth(window.innerWidth) || document.documentElement.matches(".capacitor-native")) {
      setMode("kit");
      return;
    }
    const arm = xpArm(PB1.id, now);
    if (!arm) return setMode("kit");
    setPhoneTest(true);
    if (arm === "bubble") document.documentElement.dataset.tko = "bubble";
    setMode(arm === "bubble" ? "bubble" : "kit");
  }, []);

  useEffect(() => {
    if (!phoneTest) return;
    const v = countBubbleView();
    if (bubbleDue(v) && (!db1 || (takeoverPathAllowed(pathname) && bubblePathAllowed(pathname)))) xpSeen(db1 ?? PB1.id, Date.now(), true);
    setView(v);
  }, [phoneTest, db1, pathname]);

  if (mode === null) return null;
  if (mode === "kit") return <TakeoverShown />;
  if (!view || !takeoverPathAllowed(pathname) || !bubblePathAllowed(pathname)) return null;
  return (
    <DealsBubble
      key={`${pathname}:${store}`}
      site="tcgp"
      siteName="TCG Prices"
      what="sealed"
      store={store}
      converted={market !== "US"}
      allHref={store === "ebay" ? goHref({ url: ebaySearchUrl("sealed trading cards", ebayMarketFor(market)), source: "ebay", market: ebayMarketFor(market) }, undefined, "bubble-ebay-all") : BUBBLE_ALL}
      view={view}
      load={() => bubbleTiles(takeoverQuery(pathname, [], market), market, fx, store)}
      onEvent={(k, v) => {
        try {
          track("bubble", { k, v: db1 ? `${v}:${db1}` : v });
        } catch {
          /* analytics never gets in the way */
        }
      }}
    />
  );
}

/** Never for Premium members (owner, 2026-12-13): see NoPopupsForPremium. */
export function Takeover() {
  return (
    <NoPopupsForPremium>
      <TakeoverOrBubble />
    </NoPopupsForPremium>
  );
}
