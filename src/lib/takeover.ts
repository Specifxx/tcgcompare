// THE TAKEOVER TEST ON TCG PRICES (owner, 2026-12-12: "Can we add the intrusive ads test on tcgprices too with both eBay and
// TCGPlayer prices pls … And deploy urgently"). The twin of MTG Compare's eBay takeover and DexCompare's TCGplayer takeover (both
// 11 Dec), with BOTH partners in one pop-up: live eBay listings and TCGplayer's own sealed listings, picked for this visitor.
//
// A deliberate, owner-ordered exception to the standing pop-up rules (one prompt a visit, pop-ups off since 2026-12-03,
// lib/prompt-slot.ts, DECISIONS.md 2026-12-12) for THIS test only. What still holds:
//   • never while the visitor is typing (lib/visitor-busy.ts), never over another open dialog, never in a background tab;
//   • never on the pages where a visitor pays us, signs in or writes to us (takeoverPathAllowed);
//   • it can always be closed once the CLOSE_LOCK_MS countdown ends (✕, Escape, a tap outside, "No thanks"); nothing makes a visitor
//     click an ad by accident, no redirects, the back button is left alone;
//   • eBay and TCGplayer only, never Amazon; every tile goes through /go (EPN campaign 5339155912, customid tcgprices-<mkt>-takeover-ebay-…;
//     Impact subId tcgprices-<mkt>-takeover-tcg-…), labelled Ad, rel sponsored. eBay prices are the listing's own; TCGplayer's are
//     US$, shown "≈" in the visitor's currency outside the US (lib/ad-price.ts);
//   • no new eBay call: the tiles are the import's own results (/api/takeover, CDN-cached);
//   • the SAME code for every visitor and every crawler: NO user-agent check (hiding it from Googlebot would be cloaking). Risk told:
//     Google demotes intrusive interstitials on phones. TCG Prices is already demoted, so the Google harm is small;
//   • the core-update quiet switch (lib/core-quiet.ts CORE_QUIET) turns it off while Google's December core update rolls out.
//
// RiftCompare is the control (no tests there). Read: TCG Prices before (7-11 Dec) vs during, Rift alongside, plus the events.
//
// Pure: no React, no fetch, no storage, so the rules are tested (tests/takeover.test.ts).
//
// OFF SWITCHES (any one stops it): TAKEOVER_ON = false here; CORE_QUIET = true; the Vercel variable NEXT_PUBLIC_TAKEOVER=off (next
// build); or the clock: it ends by itself at TAKEOVER.end (17 Dec 2026 02:00 UTC, five days, plus PAUSED_HOURS).
import { CORE_QUIET } from "./core-quiet";

export const TAKEOVER_ON = true;
/** Hours it was switched off during the test (a core-update pause): the end moves later by these, so it keeps its five days. */
export const PAUSED_HOURS = 0;
// KEPT ON to 16 Jan 2027 (owner, 2026-12-16: "apply the optimal recommendation to all our other sites too … All sites should have
// popups", "Turn them on - the core update is not important"): the same window as DexCompare's and MTG Compare's second run. Each
// show already carries both partners (eBay and TCGplayer taking turns), so the click's `src` is the split. Events v=2 from here.
export const TAKEOVER = { start: Date.UTC(2026, 11, 12, 0, 0), end: Date.UTC(2027, 0, 16, 0, 0) + PAUSED_HOURS * 3600e3 };
/** Every event carries v. */
// SOFTER (owner, 2026-12-19: a visitor called one of our sites "really annoying with mandatory pop up ads, with countdown timers …
// Avoid it"; "make the pop-ups less mandatory … like 3 seconds"; the same change as the shared takeover kit's "k2" on every other
// site): the close lock 5 s -> 3 s, every third page instead of every second, at most 4 a visit, and a closed pop-up never comes back
// on the same page (REOPEN_SAME_PAGE). Events carry the new version so the softer period reads apart.
export const TAKEOVER_VERSION = 3;

/** The close button (and Escape, and a tap outside) do nothing for this long after it opens. */
export const CLOSE_LOCK_MS = 3000;
/** A visit's first page: the page the visitor came for shows first. */
export const FIRST_PAGE_MS = 4000;
/** A later page of the visit that is due. */
export const LATER_PAGE_MS = 1500;
/** It shows again on every PAGE_EVERY-th page view after the last show. */
export const PAGE_EVERY = 3;
/** Off since the softer version: a closed pop-up stays closed on that page. On, a visitor still on the same page REPEAT_AFTER_MS
 *  after closing it would see it again. */
export const REOPEN_SAME_PAGE = false;
/** Only read when REOPEN_SAME_PAGE is on. */
export const REPEAT_AFTER_MS = 50_000;
/** Never two shows closer than this, whatever the pages. */
export const MIN_GAP_MS = 30_000;
/** A ceiling a visit (one tab session). */
export const MAX_PER_VISIT = 4;
/** At most this many tiles (2 columns on a phone, 4 on a desktop). */
export const MAX_TILES = 8;
/** Fewer tiles than this and it does not open (recorded "empty"). */
export const MIN_TILES = 4;

export interface TakeoverState {
  shows: number;
  lastPage: number;
  closedAt: number;
}
export const EMPTY_STATE: TakeoverState = { shows: 0, lastPage: 0, closedAt: 0 };

export function parseState(raw: string | null): TakeoverState {
  try {
    const v = JSON.parse(raw ?? "") as Partial<TakeoverState>;
    const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : 0);
    return { shows: n(v.shows), lastPage: n(v.lastPage), closedAt: n(v.closedAt) };
  } catch {
    return { ...EMPTY_STATE };
  }
}

/**
 * When it next opens on this page (ms from now), or null for not on this page. `page` is the visit's page number (1 = the first).
 * First show: on the visit's first page it is on. After that: every PAGE_EVERY-th page after the last show, or the same page
 * REPEAT_AFTER_MS after it was closed; never within MIN_GAP_MS of the last close, never more than MAX_PER_VISIT a visit.
 */
export function nextOpenIn(s: TakeoverState, page: number, now: number): number | null {
  if (s.shows >= MAX_PER_VISIT) return null;
  if (s.shows === 0) return page <= 1 ? FIRST_PAGE_MS : LATER_PAGE_MS;
  if (!s.closedAt) return null;
  const gap = Math.max(0, s.closedAt + MIN_GAP_MS - now);
  if (page - s.lastPage >= PAGE_EVERY) return Math.max(LATER_PAGE_MS, gap);
  if (page === s.lastPage && REOPEN_SAME_PAGE) return Math.max(s.closedAt + REPEAT_AFTER_MS - now, gap, 0);
  return null;
}

export const STATE_KEY = "tcgp-takeover-state"; // sessionStorage: TakeoverState
export const PAGES_KEY = "tcgp-takeover-pages"; // sessionStorage: pages seen this visit
export const SHOWN_KEY = "tcgp-takeover-shown"; // sessionStorage: the path of the visit's first show
export const NEXT_KEY = "tcgp-takeover-next"; // sessionStorage: the "went on to another page after seeing it" event was sent
export const VIEWED_KEY = "tcgp-takeover-viewed"; // localStorage: the visitor's last viewed product slugs, newest first

export function takeoverOn(now = Date.now(), env: string | undefined = process.env.NEXT_PUBLIC_TAKEOVER, quiet = CORE_QUIET): boolean {
  if (!TAKEOVER_ON || quiet) return false;
  if ((env ?? "").trim().toLowerCase() === "off") return false;
  return now >= TAKEOVER.start && now < TAKEOVER.end;
}

/** Pages it never opens on: paying us, signing in, writing to us, the cart, embeds and the outbound redirect. */
const NEVER = /^\/(?:premium|account|cart|checkout|advertise|list-your-store|contact|feedback|watches|collection|vault|giveaway|price-report|extension|embed|go|api|ig)(?:\/|$)/;
export function takeoverPathAllowed(path: string): boolean {
  return !NEVER.test(path.split("?")[0]);
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

/** The page kind, for the events. */
export function pageKind(path: string): "product" | "set" | "game" | "type" | "home" | "other" {
  const seg = path.split("?")[0].split("/").filter(Boolean);
  if (seg.length === 0) return "home";
  if (seg[0] === "card" && seg[1]) return "product";
  if (seg[0] === "sets" && seg[1]) return "set";
  if (seg[0] === "games" && seg[1]) return "game";
  if (seg[0] === "sealed" && seg[1]) return "type";
  return "other";
}

/** The product slug of a product page, else null. */
export function productOf(path: string): string | null {
  const seg = path.split("?")[0].split("/").filter(Boolean);
  return seg[0] === "card" && seg[1] && SLUG.test(seg[1]) ? seg[1] : null;
}

/** The set slug of a set page, else null. */
export function setOf(path: string): string | null {
  const seg = path.split("?")[0].split("/").filter(Boolean);
  return seg[0] === "sets" && seg[1] && SLUG.test(seg[1]) ? seg[1] : null;
}

/** The viewed list after visiting `path`: its product first, no repeats, three at most. */
export function rememberViewed(prev: readonly string[], path: string): string[] {
  const p = productOf(path);
  const clean = prev.filter((s) => typeof s === "string" && SLUG.test(s));
  return (p ? [p, ...clean.filter((s) => s !== p)] : clean).slice(0, 3);
}

export function parseViewed(raw: string | null): string[] {
  try {
    const v = JSON.parse(raw ?? "[]");
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string" && SLUG.test(s)).slice(0, 3) : [];
  } catch {
    return [];
  }
}

/**
 * The tiles' query: the page's product (or the visitor's newest viewed one) and the page's set. Kept to ONE product and one set
 * so the CDN holds few answers per page (the route is a plain function, cached six hours per URL).
 */
export function takeoverQuery(path: string, viewed: readonly string[], market: string): string {
  const q = new URLSearchParams({ m: market });
  const own = productOf(path);
  const p = own ?? viewed[0] ?? null;
  if (p) q.set("p", p);
  if (p && !own) q.set("v", "1");
  const s = setOf(path);
  if (s) q.set("s", s);
  return `/api/takeover?${q}`;
}

export type TileFrom = "page" | "viewed" | "set" | "hot";
export interface TakeoverTile {
  key: string;
  src: "ebay" | "tcgplayer";
  from: TileFrom;
  href: string;
  image: string;
  name: string;
  cents: number;
  currency: string;
}

/**
 * The grid, TCGplayer-led (owner, 2026-12-18: "the pop-up ads should be more focused around TCG player"; takeover tags 12-18 Dec:
 * TCGplayer tiles A$191.56 from 14 orders across Dex/MTG/TCG Prices/Gundam vs eBay tiles A$29.98 from 4): three TCGplayer tiles,
 * then one eBay, repeating (TCGplayer first), each list already in its tailored order (the product, its set, then the most popular
 * sealed). Where one side runs short the other fills. One product appears once, on TCGplayer when both have it.
 */
export function mergeTiles(ebay: readonly TakeoverTile[], tcg: readonly TakeoverTile[], max = MAX_TILES): TakeoverTile[] {
  const out: TakeoverTile[] = [];
  const seen = new Set<string>();
  const t = tcg.filter((x) => !seen.has(x.key) && seen.add(x.key));
  const e = ebay.filter((x) => !seen.has(x.key) && seen.add(x.key));
  let ti = 0;
  let ei = 0;
  while (out.length < max && (ti < t.length || ei < e.length)) {
    const ebaySlot = out.length % 4 === 3;
    if ((ebaySlot && ei < e.length) || ti >= t.length) out.push(e[ei++]);
    else out.push(t[ti++]);
  }
  return out;
}

/** Seconds open before it was closed, in buckets: 5, 6-10, 11-30, 31+. */
export function closeBucket(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s <= 5) return "5";
  if (s <= 10) return "6-10";
  if (s <= 30) return "11-30";
  return "31+";
}
