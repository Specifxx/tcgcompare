// THE TEST KIT (owner, 2026-12-03: "we need to do some more A/B testing on these major areas: revenue (ads / Premium), growth
// (buy clicks, analytics, visitors), retention"; DECISIONS.md "The test kit"; plan: strategy/ab-programme-2026-12-03.html).
// The same file runs on DexCompare, MTG Compare and TCG Prices (only the `send` import differs), so a test is a line in XP_TESTS
// and the goals are counted for it by themselves.
//
// HOW A TEST IS DRAWN. A coin per test, in the visitor's own browser (localStorage `xp-<id>`), tossed by XP_BOOT_SCRIPT in <head>
// BEFORE the first paint, which then hides the arms the visitor is not in. Every arm is in the server HTML (<XpShow>, components/Xp.tsx):
// the control as it is, the others with the `hidden` attribute, so the page is the same for every visitor, a crawler and the CDN, and
// nothing moves when the script runs (it runs before anything is drawn). No script, no storage, or outside a test's dates: the
// control, and nothing is counted.
//
// WHAT IS COUNTED. ONE Vercel event, `xp`, ONE property `k` = "<test>:<arm>:<stage>", so a read is one query per site
// (by eventData/k). Every stage is sent at most once a visit (sessionStorage), so a count is a number of visits:
//   seen    the page that carries the test was drawn for this visit (the exposure; <XpSeen>)
//   first   the visitor's first exposure ever (once per browser): the denominator for `back`
//   buy     any buy click (a store, eBay, TCGplayer, Amazon) later in a visit that saw the test
//   paid    a click that can earn (eBay, TCGplayer, Amazon)    tcg / ebay  that network's own click
//   signup  a price alert, a back-in-stock alert or the weekly drops email
//   back    the visitor came back on a later day, within XP_BACK_DAYS of `first` (once per browser): retention
// The read (RiftCompare, lib/earnings/experiments.ts) divides each goal by `seen` (back by `first`) per arm: a two-proportion test.
// The rules were fixed before any number: no verdict before the end date; then p < 0.05 two-sided on the test's FIRST goal ships the
// winner to everyone, otherwise the control stays (ops/ab-daily/RULES.md). Nothing about the visitor is sent.
import { track as send } from "@vercel/analytics";
import { visitStep } from "./visit-signals";

export type XpStage = "seen" | "first" | "buy" | "paid" | "tcg" | "ebay" | "signup" | "back" | "deep" | "switch";
export interface XpTest {
  id: string;
  /** arms[0] is the control. Two arms (a coin), or three (A/B/C since lb1: the control and two variants, a fair three-way draw). */
  arms: readonly string[];
  /** First moment (UTC) the coin is tossed and the arms are drawn. */
  start: string;
  /** From this moment everyone gets the control again; the winner ships as an ordinary change. */
  end: string;
}

// The tests on THIS site. A new test takes a new id (never reuse one: its coins are still in browsers).
export const XP_TESTS: readonly XpTest[] = [
  // t1 RETENTION (with DexCompare and MTG Compare, which run it too): the weekly price drops email (KeepUpStrip, email only) under the
  //    price alert on a product page (on), against none (off). Goals: sign-ups per visit, then coming back on a later day (back / first).
  //    r1 and g1 run on Dex and MTG only: this site has no best-price card (owner, 2026-11-14: no row is marked the cheapest).
  { id: "t1", arms: ["off", "on"], start: "2026-12-08T00:00:00Z", end: "2026-12-22T00:00:00Z" },
  // v1 REVENUE (owner, 2026-12-16: "research and implement more revenue boosting A/B tests"): every tile that can be bought carries a
  //    visible "View deals" button (b) under its price, against today's tile (a), whose whole card is the link. The same test (h1) on
  //    DexCompare and MTG Compare was called in three days: buy clicks per visit 17.3% against 6.5%, and shipped there on 11 Dec.
  //    The button opens the same quick view the tile does. Exposure: a page that drew at least one such tile (components/Xp.tsx
  //    XpSeenIf, in the root layout). Goal: buy clicks per visit, then paid.
  //    SEQUENTIAL (TCGEmpire lib/earnings/experiments.ts): daily look from day 3, early call at p < 0.005 with 100+ hits; else p < 0.04.
  //    FINISHED 31 Dec 2026, no winner: buy clickers 42 of 1,546 visitors (b) against 33 of 1,517 (a), 2.7% against 2.2%, p 0.33.
  //    The button is removed and the tile stays as it was (DECISIONS.md, 2027-01-01).
  { id: "v1", arms: ["a", "b"], start: "2026-12-18T00:00:00Z", end: "2027-01-01T00:00:00Z" },
  // wt1 GROWTH, the winter look (owner, 2026-12-17: "light blue and snowflakes ... redesigning some of the UI, some of the graphics
  //    ... we need to be constantly changing until we optimize"). A site-wide look, so the boot script also stamps the arm on <html>
  //    (data-xp-wt1) and globals.css (winter-wt1 block) dresses the page from it: ice-blue surfaces by day, midnight blue at night, a
  //    light snowfall in the top band and Penny in a hat and scarf. Prices, buttons, paid rows and the layout never change. Against
  //    today's look (off). Exposure: every page (layout.tsx). Goals: buy clicks per visit, then a second page in the visit (`deep`,
  //    the opposite of a bounce), sign-ups and coming back. SEQUENTIAL. It ends on 1 January, and the winter look with it.
  // wt1 CUT 21 Dec 2026 under the cut rule (owner, 20 Dec: "if they're significantly underperforming, we need to cut them early"):
  //    buy clicks per visitor 48% lower on the winter look (Dex 64% lower), a second page 37% lower, p < 0.01 (TCGEmpire experiments.ts harmOf). Everyone gets "off", today's site.
  { id: "wt1", arms: ["off", "on"], start: "2026-12-18T00:00:00Z", end: "2026-12-21T02:00:00Z" },
  // f1 REVENUE (owner, 2026-12-17: "80% of the buy clicks to be on eBay or TCG Player or Amazon ... we're giving the other ones too
  //    much room"): 3-16 Dec 53% of this site's buy clicks reached a paid row, the stores from the table's third row down took the
  //    rest. "fold": a price table shows the paid rows, then ONLY the first store (its price and button untouched: the cheapest price
  //    is never hidden), then "Compare N more stores", which opens the rest in place; "off": today. One tree for both arms: the boot
  //    script marks <html data-xp-f1> and globals.css hides `.f1-rest` (no layout shift). Exposure: a table with stores to fold
  //    (PriceTable). Goal: paid clicks per visit, guard buy. The same test runs on DexCompare, MTG Compare, RiftCompare and OP Compare.
  //    SEQUENTIAL, first look 21 Dec.
  // f1 ENDED 2026-12-20 (owner: a price comparison site must show every store, not only eBay and TCGplayer;
  // the fold arm hid all but the cheapest store behind "Compare N more"). Past its end the boot sets no data-xp-f1.
  { id: "f1", arms: ["off", "fold"], start: "2026-12-18T00:00:00Z", end: "2026-12-20T06:00:00Z" },
  // th1 GROWTH, the default theme (owner, 2026-12-18: "the default theme for … our compare sites except for TCG prices should be dark
  //    theme. Actually, we should do some A/B testing on the theme … see which themes are better for users"). TCG Prices opens light
  //    (SITE.theme.defaultMode, the shop-window look of 28 Nov) and stays light for everyone after the test unless dark wins clearly;
  //    arm "dark" opens it dark instead, ONLY for a browser that had no saved theme of its own when it first met the test (lib/theme.ts
  //    THEME_BOOT_SCRIPT reads data-xp-th1 and marks such a browser `xp-th1-in`). A saved choice always wins; a visitor who flips the
  //    toggle keeps their pick and is still counted in their arm (`switch`, once a browser). The reverse of DexCompare's and MTG
  //    Compare's th1 (dark control): read pooled as dark vs light. Exposure: every page for an `in` browser (layout.tsx, deep). Goals:
  //    buy clicks per visit (decides), then deep, back, switch; guard: paid. Only the palette changes. SEQUENTIAL.
  // tg1 REVENUE (owner, 2026-12-18: "TCG player is our biggest lever … the price rows should be more focused on TCG player. Maybe
  //    TCG player can have a bit of a glow"). 1-17 Dec tagged earnings per click: TCGplayer A$0.28 vs eBay A$0.16 pooled over Dex, MTG,
  //    Rift, OP and TCG Prices (Impact/EPN tags against Vercel buy_click). "glow": every TCGplayer row (the priced row and the search
  //    row, in tables and quick views) gets a soft blue wash, a brand bar on its left edge and a ring on its button; "off": today.
  //    Nothing moves, no row is called the cheapest, the Ad tag stays. One tree: <html data-xp-tg1> and globals.css (tg1 block).
  //    Exposure: a table with a TCGplayer row (PriceTable). Goal: TCGplayer clicks per visit (decides), guard paid and buy (a TCGplayer
  //    gain that costs eBay or store clicks overall is not a win). The same test runs on DexCompare, MTG Compare and RiftCompare.
  //    SEQUENTIAL, first look 22 Dec.
  //    ENDED 30 Dec, three days early (owner, 2026-12-30: "Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix
  //    that pls"): half of all visitors saw only TCGplayer's row lit up. Everyone gets "off": eBay's and TCGplayer's rows look alike.
  { id: "tg1", arms: ["off", "glow"], start: "2026-12-19T00:00:00Z", end: "2026-12-30T07:00:00Z" },
  { id: "th1", arms: ["light", "dark"], start: "2026-12-19T00:00:00Z", end: "2027-01-02T00:00:00Z" },
  // pb1 REVENUE + RETENTION, PHONES ONLY (owner, 2026-12-19: "a little bubble in the bottom left ... TCG player deals ... the three
  //    dots and you can just dismiss that ... It's either the pop-up ads or that"). Phones (<768px) only, while the takeover runs.
  //    "popup" (control): the toned-down takeover as it is. "bubble": no pop-up; from the visit's 2nd page a "TCGplayer deals" pill
  //    bottom-left opens a sheet of TCGplayer's sealed deals, cases first (components/DealsBubble.tsx). Exposed: a phone on its visit's
  //    2nd page (components/Takeover.tsx), `deep` on its 3rd. Goal paid; guard buy; deep and back are the retention answer.
  //    SEQUENTIAL (TCGEmpire experiments.ts pb1, pooled with DexCompare and MTG Compare).
  { id: "pb1", arms: ["popup", "bubble"], start: "2026-12-20T00:00:00Z", end: "2027-01-03T00:00:00Z" },
  // gp1 GROWTH, guarded (owner, 2026-12-21: build the "is this a good price?" checker; brief: guard buy clicks and earnings per
  //    visitor). "on": one quiet line under a sealed product page's price table, "Quoted a different price? Check if it's a good
  //    deal", to that product's checker page (lib/good-price.ts); "off": no line. Exposure: a sealed product page. Goals: buy clicks
  //    per visit (decides; a line that takes buy clicks off the page is cut early by the 20 Dec rule), guard paid. How many checks it
  //    brings is the `gp_check` event. SEQUENTIAL.
  { id: "gp1", arms: ["off", "on"], start: "2026-12-22T00:00:00Z", end: "2027-01-05T00:00:00Z" },
  // db1p / db1d REVENUE + RETENTION (owner, 2026-12-21, pop-ups off since 20 Dec: "Yes let's do that and we can also have something
  //    similar on the desktops websites"): the deals bubble on its own, against nothing. "hold" (the control) gets no bubble; "bubble"
  //    gets the bottom-left "TCGplayer deals" pill from the visit's 2nd page (phone: a sheet; desktop: a small panel above the pill, no
  //    backdrop). db1p is read on phones (under 768px), db1d on desktops; a browser is exposed only to its own device's test. Never while
  //    a takeover runs, never for Premium. Exposure: the visit's 2nd page on an allowed path (Takeover.tsx). Goal: paid clicks per
  //    visit, guard buy, then tcg, deep and back. SEQUENTIAL (TCGEmpire experiments.ts db1p, db1d, pooled with Dex and MTG).
  //    From 21 Dec ~11:00 UTC (owner's card: "Yes, 50/50 eBay and TCGplayer") half the bubble arm sees eBay deals instead (a second coin,
  //    lib/deals-bubble.ts bubbleStore; event v `<site>:b3-<store>`, /go from bubble-ebay): the arms and goals are unchanged.
  { id: "db1p", arms: ["hold", "bubble"], start: "2026-12-21T00:00:00Z", end: "2026-12-22T01:00:00Z" },
  { id: "db1d", arms: ["hold", "bubble"], start: "2026-12-21T00:00:00Z", end: "2026-12-22T01:00:00Z" },
  // sg1p / sg1d (the "Suggested for you" panel against nothing) was closed by the owner on 2026-12-28, before its first day: every
  //    visitor who is not Premium gets the panel (lib/suggest-panel.ts).
  // lb1 REVENUE, A/B/C (owner, 2026-12-29: "a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to see
  //    if it actually earns money on tcgprices and dexcompare"): one wide ad bar at the top of the shopping pages (products, sets, games, sealed lists), under the header and
  //    above the title. A third of visitors each: "off" (the holdout), "ebay", "tcg". The coin picks the shop, so the test answers both
  //    "does a leaderboard add money?" and "which shop's?". CSS from <html data-xp-lb1> holds the bar's height before the first paint.
  //    Exposure: a shopping page, counted the same in every arm (components/Leaderboard.tsx). Goal: paid clicks per visit, the WHOLE
  //    visit and not the bar's own clicks; guard: buy; then tcg, ebay. Each bar is read against "off" at half the usual p bounds.
  //    SEQUENTIAL (TCGEmpire experiments.ts lb1-ebay, lb1-tcg, pooled over DexCompare and TCG Prices). Remove rule: a bar that does not
  //    raise the visit's estimated earnings goes.
  { id: "lb1", arms: ["off", "ebay", "tcg"], start: "2026-12-31T00:00:00Z", end: "2027-01-14T00:00:00Z" },
];

export const XP_BACK_DAYS = 14;
const COIN = (id: string) => `xp-${id}`;
const EXPOSED = "xp-x"; // localStorage: {id: first exposure day (YYYY-MM-DD) + "|" + 1 once `back` was sent}
const VISIT = "xp-v"; // sessionStorage: the stages already sent this visit, and the tests seen this visit

/** Is the test running at this moment? Pure. */
export function xpLive(t: XpTest, now: number): boolean {
  return now >= Date.parse(t.start) && now < Date.parse(t.end);
}

/** The arm a coin value names, or null. Pure. */
export function armFrom(t: XpTest, v: string | null): string | null {
  return v != null && t.arms.includes(v) ? v : null;
}

/** The CSS that shows the visitor's arm and hides the others ([data-xps="<id>-<arm>"]). Pure, shared with the boot script. */
export function xpCss(assigned: Record<string, string>): string {
  let css = "";
  for (const t of XP_TESTS) {
    const arm = assigned[t.id];
    if (!arm) continue;
    for (const a of t.arms) css += `[data-xps="${t.id}-${a}"]{display:${a === arm ? "contents" : "none"}!important}`;
  }
  return css;
}

/**
 * The <head> script: for each live test, read or toss the coin and write the CSS that draws the visitor's arm, before the first paint.
 * Self-contained (no imports at run time); a failure leaves the control.
 */
export const XP_BOOT_SCRIPT = `(function(){try{window.va=window.va||function(){(window.vaq=window.vaq||[]).push([].slice.call(arguments))};}catch(e){}try{var A={},T=${JSON.stringify(XP_TESTS.map((t) => [t.id, t.arms, Date.parse(t.start), Date.parse(t.end)]))},n=Date.now(),c="";for(var i=0;i<T.length;i++){var t=T[i];if(n<t[2]||n>=t[3])continue;var k="xp-"+t[0],v=localStorage.getItem(k);if(t[1].indexOf(v)<0){v=t[1][Math.floor(Math.random()*t[1].length)];localStorage.setItem(k,v);}A["data-xp-"+t[0]]=v;for(var j=0;j<t[1].length;j++)c+='[data-xps="'+t[0]+"-"+t[1][j]+'"]{display:'+(t[1][j]===v?"contents":"none")+"!important}";}if(c){var s=document.createElement("style");s.setAttribute("data-xp","");s.textContent=c;document.head.appendChild(s);}}catch(e){}try{var H=document.documentElement,put=function(){for(var a in A)if(H.getAttribute(a)!==A[a])H.setAttribute(a,A[a])};put();if(typeof MutationObserver=="function")new MutationObserver(put).observe(H,{attributes:true});}catch(e){}})();`;

/** This visitor's arm in a live test, as the boot script tossed it; null outside its dates, before the toss, or without storage. */
export function xpArm(id: string, now: number = Date.now()): string | null {
  const t = XP_TESTS.find((x) => x.id === id);
  if (!t || typeof window === "undefined" || !xpLive(t, now)) return null;
  try {
    return armFrom(t, window.localStorage.getItem(COIN(id)));
  } catch {
    return null;
  }
}

function visit(): { sent: string[]; seen: string[] } {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(VISIT) ?? "null") as { sent?: unknown; seen?: unknown } | null;
    return { sent: Array.isArray(v?.sent) ? (v!.sent as string[]) : [], seen: Array.isArray(v?.seen) ? (v!.seen as string[]) : [] };
  } catch {
    return { sent: [], seen: [] };
  }
}

function emit(id: string, arm: string, stage: XpStage, v: { sent: string[]; seen: string[] }): void {
  const key = `${id}:${stage}`;
  if (v.sent.includes(key)) return;
  v.sent.push(key);
  try {
    send("xp", { k: `${id}:${arm}:${stage}` });
  } catch {
    /* analytics never gets in the way */
  }
}

function save(v: { sent: string[]; seen: string[] }): void {
  try {
    window.sessionStorage.setItem(VISIT, JSON.stringify(v));
  } catch {
    /* nothing kept: at worst a stage is sent twice in one visit */
  }
}

export const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);

/** The exposure: this visit drew a page that carries the test. With `deep`, every later page of the visit also counts `deep`. */
export function xpSeen(id: string, now: number = Date.now(), deep = false): void {
  const arm = xpArm(id, now);
  if (!arm) return;
  const v = visit();
  // `deep` (opt-in, a site-wide test): a later page in the same visit, so a visit that never sends it bounced.
  if (deep && v.seen.includes(id)) emit(id, arm, "deep", v);
  emit(id, arm, "seen", v);
  if (!v.seen.includes(id)) v.seen.push(id);
  save(v);
  try {
    const ls = window.localStorage;
    const x = JSON.parse(ls.getItem(EXPOSED) ?? "{}") as Record<string, string>;
    if (!x[id]) {
      x[id] = dayOf(now);
      ls.setItem(EXPOSED, JSON.stringify(x));
      send("xp", { k: `${id}:${arm}:first` });
    }
  } catch {
    /* no storage: no `first`, no `back` */
  }
}

/** One stage for one test (not every test the visit saw): th1's `switch`, sent once a browser (localStorage), not once a visit. */
export function xpOnce(id: string, stage: XpStage, now: number = Date.now()): void {
  const arm = xpArm(id, now);
  if (!arm) return;
  try {
    const key = `xp-${id}-${stage}`;
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
  } catch {
    return;
  }
  try {
    send("xp", { k: `${id}:${arm}:${stage}` });
  } catch {
    /* analytics never gets in the way */
  }
}

/** The goals a buy click reaches: buy always; paid, tcg, ebay by the link's retailer (or its rel="sponsored"). Pure. */
export function buyStages(retailer: string, sponsored = false): XpStage[] {
  const r = retailer.toLowerCase();
  const out: XpStage[] = ["buy"];
  const tcg = r.includes("tcgplayer");
  const ebay = r.includes("ebay");
  if (sponsored || tcg || ebay || r.includes("amazon")) out.push("paid");
  if (tcg) out.push("tcg");
  if (ebay) out.push("ebay");
  return out;
}

/** A goal reached in this visit: counted once a visit for every test the visit has seen. */
export function xpGoal(stages: XpStage | XpStage[], now: number = Date.now()): void {
  if (typeof window === "undefined") return;
  const v = visit();
  if (!v.seen.length) return;
  for (const id of v.seen) {
    const arm = xpArm(id, now);
    if (!arm) continue;
    for (const s of Array.isArray(stages) ? stages : [stages]) emit(id, arm, s, v);
  }
  save(v);
}

/** A buy click (OutboundLink, the track wrapper): its goals for every test seen this visit. */
export function xpBuy(retailer: string, sponsored = false, now: number = Date.now()): void {
  const stages = buyStages(retailer, sponsored);
  visitStep("buy");
  if (stages.includes("paid")) visitStep("paid");
  xpGoal(stages, now);
}

/** Which tests a return on `today` counts as `back` for: first seen on an earlier day, within XP_BACK_DAYS, not yet counted. Pure. */
export function dueBack(x: Record<string, string>, today: string): string[] {
  const out: string[] = [];
  for (const [id, v] of Object.entries(x)) {
    const [day, done] = v.split("|");
    if (done || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day >= today) continue;
    const gap = (Date.parse(today) - Date.parse(day)) / 864e5;
    if (gap <= XP_BACK_DAYS) out.push(id);
  }
  return out;
}

/** Every page load (components/Xp.tsx XpRoot): a visitor who saw a test on an earlier day is back. Counted even after the test ends
 *  (the arm is read from the coin, which stays), so a return is read XP_BACK_DAYS past the end. */
export function xpReturn(now: number = Date.now()): void {
  if (typeof window === "undefined") return;
  try {
    const ls = window.localStorage;
    const x = JSON.parse(ls.getItem(EXPOSED) ?? "{}") as Record<string, string>;
    const due = dueBack(x, dayOf(now));
    if (!due.length) return;
    for (const id of due) {
      const t = XP_TESTS.find((y) => y.id === id);
      const arm = t ? armFrom(t, ls.getItem(COIN(id))) : null;
      x[id] = `${x[id]}|1`;
      if (arm) send("xp", { k: `${id}:${arm}:back` });
    }
    ls.setItem(EXPOSED, JSON.stringify(x));
  } catch {
    /* no storage: nothing */
  }
}
