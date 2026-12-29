// Two data studies behind the guides, computed from the same committed files as every page, so the numbers in a guide
// are today's (a guide's html uses {{study:...}} tokens, lib/post-render.ts). Pure over the catalogue: no network, no
// request. Prices are TCGplayer's US market price in dollars and US store prices in dollars, never converted.
import { boxesInCase, perBoxCents } from "./case-boxes";
import { caseFor } from "./case-link";
import { meta, priceOf, products, productsInSet, refCents, setById, summaryOf } from "./data";
import { usStoreLow } from "./hub-snippet";
import { LINES } from "./lines";
import { money } from "./format";
import { storesVsTcgplayer, type ReportRow } from "./market-report";
import { shortName } from "./names";
import { escapeHtml } from "./html";
import type { GameLine, Product } from "./site-types";
import { buyFact } from "./buy-guide";
import { dayOf } from "./answer-lines";
import { seoSet } from "./game-seo";

const median = (xs: number[]): number => {
  const s = xs.slice().sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

const releasedSealed = (line: GameLine, type?: string): Product[] =>
  products().filter((p) => {
    if (p.kind !== "sealed" || (type && p.sealedType !== type)) return false;
    const s = setById(p.setId);
    return !!s && s.line === line.id && !s.upcoming && refCents(p.id) != null;
  });

export interface BoxRow { line: GameLine; count: number; median: number; cheapest: Product; priciest: Product; newest: Product }

/** Not a standard booster box: displays of decks or double packs, cases, premium and class variants, other languages. */
const NOT_STANDARD_BOX = /deck|double pack|case|collector|jumpstart|mystery|jumbo|half|bundle|buddyfight|mastery|carbonite|premium|alter edition|japanese|\(jp\)|korean|chinese/i;

/**
 * A game's standard booster boxes in released sets (2026-11-30, after a reader check: a "Booster Box" type also holds deck
 * displays, double-pack displays and premium versions, which made medians nobody would recognise). The name must say
 * Booster Box or Booster Display, nothing in NOT_STANDARD_BOX may appear in it or its set, and each set keeps one box,
 * its cheapest (the standard print beside a 1st Edition, Precious or Set/Collector version). Pure over the catalogue.
 */
export function standardBoxes(line: GameLine): Product[] {
  const bySet = new Map<number, Product>();
  for (const p of releasedSealed(line, "Booster Box")) {
    const s = setById(p.setId);
    if (!s?.releasedOn || !/booster (box|display)/i.test(p.name) || NOT_STANDARD_BOX.test(p.name) || NOT_STANDARD_BOX.test(s.name)) continue;
    const cur = bySet.get(p.setId);
    if (!cur || refCents(p.id)! < refCents(cur.id)!) bySet.set(p.setId, p);
  }
  return [...bySet.values()];
}

/** Per game: its standard released booster boxes with a TCGplayer market price, their median, cheapest, dearest and newest. */
export function boxRows(minBoxes = 5): BoxRow[] {
  const out: BoxRow[] = [];
  for (const line of LINES) {
    const boxes = standardBoxes(line);
    if (boxes.length < minBoxes) continue;
    const byPrice = boxes.slice().sort((a, b) => refCents(a.id)! - refCents(b.id)!);
    const rel = (p: Product) => setById(p.setId)?.releasedOn ?? "";
    const newest = boxes.slice().sort((a, b) => rel(b).localeCompare(rel(a)) || refCents(a.id)! - refCents(b.id)!)[0];
    out.push({ line, count: boxes.length, median: median(boxes.map((p) => refCents(p.id)!)), cheapest: byPrice[0], priciest: byPrice[byPrice.length - 1], newest });
  }
  return out.sort((a, b) => b.median - a.median);
}

/** `backed`: a second US store sells it within a fifth of the cheapest price, so the price can stand alone in a sentence. */
export interface BoxBuyRow { line: GameLine; box: Product; storeCents: number; storeCount: number; ref: number; backed: boolean }

/**
 * Per game: the newest standard booster box a US store has in stock today (ties: the cheaper store price), its cheapest US
 * store price, TCGplayer's market price and how many US stores have it. The "what does a box cost if I buy one now" answer
 * beside the medians (2026-12-03, Search Console: "how much is a booster box" sat on page 2). Cheapest store price first.
 */
/** A "booster box" TCGplayer values under US$20 is a mini or promo display, not what a buyer means; it would lead the answer. */
const MIN_BOX_REF = 2000;

export function boxBuyRows(): BoxBuyRow[] {
  const out: BoxBuyRow[] = [];
  for (const line of LINES) {
    const cands = standardBoxes(line)
      .map((box) => {
        const us = priceOf(box.id).offers.filter((o) => usStoreLow([o]) != null);
        return { box, us, rel: setById(box.setId)?.releasedOn ?? "" };
      })
      .filter((x) => x.us.length > 0 && refCents(x.box.id)! >= MIN_BOX_REF)
      .map((x) => ({ ...x, low: Math.min(...x.us.map((o) => o.cents)) }))
      .sort((a, b) => b.rel.localeCompare(a.rel) || a.low - b.low);
    const top = cands[0];
    if (!top) continue;
    const stores = (max: number) => new Set(top.us.filter((o) => o.cents <= max).map((o) => o.source)).size;
    out.push({ line, box: top.box, storeCents: top.low, storeCount: stores(Infinity), ref: refCents(top.box.id)!, backed: stores(top.low * 1.2) >= 2 });
  }
  return out.sort((a, b) => a.storeCents - b.storeCents);
}

/**
 * The guide's first sentence: the newest box's price in each game named, in the order given (the games people ask about, chosen by
 * the guide). A game with no box in stock today, or a price no second store backs, is left out; none left is an empty string.
 */
export function boxAnswer(rows: readonly BoxBuyRow[], ids: readonly string[], day: string | null): string {
  const said = ids.flatMap((id) => rows.filter((r) => r.line.id === id && r.backed));
  if (!said.length) return "";
  const setName = (r: BoxBuyRow) => { const s = setById(r.box.setId); return s ? seoSet(s).name : shortName(r.box.name); };
  const part = (r: BoxBuyRow) => `${money(r.storeCents)} for ${escapeHtml(r.line.short)} (<a href="/card/${r.box.slug}">${escapeHtml(setName(r))}</a>)`;
  const last = said.length - 1;
  const list = said.map((r, i) => (i === 0 ? part(r) : `${i === last ? (last > 1 ? ", and " : " and ") : ", "}${part(r)}`)).join("");
  return `The newest booster box costs ${list}, at each game's cheapest US store ${day ? `on ${day}` : "today"}.`;
}
export const boxAnswerToday = (ids: string): string => boxAnswer(boxBuyRows(), ids.split(","), dayOf(meta()?.updatedAt));

export function boxBuyTable(): string {
  const rows = boxBuyRows();
  if (!rows.length) return "";
  const tr = rows
    .map((r) => `<tr><td>${gameLink(r.line)}</td><td><a href="/card/${r.box.slug}">${escapeHtml(shortName(r.box.name))}</a></td><td><b>${money(r.storeCents)}</b></td><td>${money(r.ref)}</td><td>${r.storeCount}</td></tr>`)
    .join("");
  return `<table><thead><tr><th>Game</th><th>Newest box in stock</th><th>Cheapest US store</th><th>TCGplayer market</th><th>US stores with it</th></tr></thead><tbody>${tr}</tbody></table>`;
}

export interface BeatRow { line: GameLine; compared: number; storeCheaper: number; medianSaving: number | null }

/** Per game: how often a US store sells below TCGplayer's market price, over every released sealed product of US$5 or more. */
export function beatRows(minCompared = 30): BeatRow[] {
  const out: BeatRow[] = [];
  for (const line of LINES) {
    const rows: ReportRow[] = releasedSealed(line).map((p) => ({ p, ref: refCents(p.id), best: summaryOf(p.id).best, change30d: null }));
    const s = storesVsTcgplayer(rows);
    if (s.compared >= minCompared) out.push({ line, ...s });
  }
  return out.sort((a, b) => b.storeCheaper / b.compared - a.storeCheaper / a.compared);
}

const link = (p: Product) => `<a href="/card/${p.slug}">${escapeHtml(shortName(p.name))}</a> (${money(refCents(p.id))})`;
const gameLink = (l: GameLine) => `<a href="/games/${l.slug}">${escapeHtml(l.short)}</a>`;

export function boxTable(): string {
  const rows = boxRows();
  if (!rows.length) return "";
  const tr = rows.map((r) => `<tr><td>${gameLink(r.line)}</td><td>${r.count}</td><td><b>${money(r.median)}</b></td><td>${link(r.cheapest)}</td><td>${link(r.priciest)}</td><td>${link(r.newest)}</td></tr>`).join("");
  return `<table><thead><tr><th>Game</th><th>Boxes</th><th>Median box</th><th>Cheapest box</th><th>Dearest box</th><th>Newest box</th></tr></thead><tbody>${tr}</tbody></table>`;
}

export function beatTable(): string {
  const rows = beatRows();
  if (!rows.length) return "";
  const tr = rows
    .map((r) => `<tr><td>${gameLink(r.line)}</td><td>${r.compared}</td><td><b>${Math.round((100 * r.storeCheaper) / r.compared)}%</b></td><td>${r.medianSaving == null ? "—" : `${r.medianSaving}%`}</td></tr>`)
    .join("");
  return `<table><thead><tr><th>Game</th><th>Products compared</th><th>A US store is cheaper</th><th>Median saving when it is</th></tr></thead><tbody>${tr}</tbody></table>`;
}

/** Single facts the prose quotes. Unknown key: an empty string, so a typo shows as a gap in the test, never a wrong number. */
export function fact(key: string): string {
  if (key.includes(":")) return factArg(key);
  const b = boxRows();
  const w = beatRows();
  switch (key) {
    case "boxGames": return String(b.length);
    case "boxCount": return String(b.reduce((n, r) => n + r.count, 0));
    case "dearestGame": return b[0] ? escapeHtml(b[0].line.short) : "";
    case "dearestMedian": return b[0] ? money(b[0].median) : "";
    case "cheapestGame": return b.length ? escapeHtml(b[b.length - 1].line.short) : "";
    case "cheapestMedian": return b.length ? money(b[b.length - 1].median) : "";
    case "buyBoxGames": return String(boxBuyRows().length);
    case "buyBoxLowGame": { const r = boxBuyRows()[0]; return r ? escapeHtml(r.line.short) : ""; }
    case "buyBoxLowPrice": { const r = boxBuyRows()[0]; return r ? money(r.storeCents) : ""; }
    case "buyBoxMedian": { const r = boxBuyRows(); return r.length ? money(median(r.map((x) => x.storeCents))) : ""; }
    case "buyBoxHighGame": { const r = boxBuyRows().at(-1); return r ? escapeHtml(r.line.short) : ""; }
    case "buyBoxHighPrice": { const r = boxBuyRows().at(-1); return r ? money(r.storeCents) : ""; }
    case "beatGames": return String(w.length);
    case "beatBestGame": return w[0] ? escapeHtml(w[0].line.short) : "";
    case "beatBestPct": return w[0] ? `${Math.round((100 * w[0].storeCheaper) / w[0].compared)}%` : "";
    case "beatWorstGame": return w.length ? escapeHtml(w[w.length - 1].line.short) : "";
    case "beatWorstPct": return w.length ? `${Math.round((100 * w[w.length - 1].storeCheaper) / w[w.length - 1].compared)}%` : "";
    default: return "";
  }
}

// ---- Per-set studies for one game (guides on a single game) ----

const lineOf = (id: string): GameLine | null => LINES.find((l) => l.id === id) ?? null;
const monthsSince = (iso: string | null | undefined, now = Date.now()): number | null => {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : Math.max(0, Math.round((now - t) / (30.44 * 864e5)));
};

/** One game's released booster boxes, newest set first: price, age and how many stores have it in stock today. */
export function setBoxRows(lineId: string): { p: Product; set: string; rel: string; months: number | null; ref: number; stock: number }[] {
  const line = lineOf(lineId);
  if (!line) return [];
  return releasedSealed(line, "Booster Box")
    .map((p) => ({ p, s: setById(p.setId)! }))
    .sort((a, b) => (b.s.releasedOn ?? "").localeCompare(a.s.releasedOn ?? ""))
    .map(({ p, s }) => ({ p, set: s.name, rel: s.releasedOn ?? "", months: monthsSince(s.releasedOn), ref: refCents(p.id)!, stock: summaryOf(p.id).inStockSources }));
}

export function setBoxTable(lineId: string): string {
  const rows = setBoxRows(lineId);
  if (!rows.length) return "";
  const tr = rows
    .map((r) => `<tr><td><a href="/card/${r.p.slug}">${escapeHtml(shortName(r.p.name))}</a></td><td>${escapeHtml(r.rel.slice(0, 7))}</td><td>${r.months ?? "—"}</td><td><b>${money(r.ref)}</b></td><td>${r.stock}</td></tr>`)
    .join("");
  return `<table><thead><tr><th>Booster box</th><th>Released</th><th>Months old</th><th>TCGplayer market</th><th>Stores with stock</th></tr></thead><tbody>${tr}</tbody></table>`;
}

export interface VariantPair { set: string; base: Product; premium: Product; ratio: number }

/** Sets where a game sells a booster product in a standard and a premium edition (name carries `word`), same set. */
export function variantPairs(lineId: string, word: string): VariantPair[] {
  const line = lineOf(lineId);
  if (!line) return [];
  const re = new RegExp(word, "i");
  const bySet = new Map<number, Product[]>();
  for (const p of releasedSealed(line)) if (/booster (box|display)/i.test(p.name) || p.sealedType === "Booster Box") bySet.set(p.setId, [...(bySet.get(p.setId) ?? []), p]);
  const out: VariantPair[] = [];
  for (const [setId, ps] of bySet) {
    const prem = ps.filter((p) => re.test(p.name));
    const base = ps.filter((p) => !re.test(p.name));
    if (prem.length === 1 && base.length === 1) out.push({ set: setById(setId)!.name, base: base[0], premium: prem[0], ratio: refCents(prem[0].id)! / refCents(base[0].id)! });
  }
  return out.sort((a, b) => (setById(b.base.setId)!.releasedOn ?? "").localeCompare(setById(a.base.setId)!.releasedOn ?? ""));
}

export function variantTable(lineId: string, word: string): string {
  const rows = variantPairs(lineId, word);
  if (!rows.length) return "";
  const tr = rows
    .map((r) => `<tr><td>${escapeHtml(r.set)}</td><td><a href="/card/${r.base.slug}">${money(refCents(r.base.id))}</a></td><td><a href="/card/${r.premium.slug}">${money(refCents(r.premium.id))}</a></td><td><b>${r.ratio.toFixed(1)}×</b></td></tr>`)
    .join("");
  return `<table><thead><tr><th>Set</th><th>Standard box</th><th>${escapeHtml(word)} edition</th><th>Price multiple</th></tr></thead><tbody>${tr}</tbody></table>`;
}

/** A product photo with its live price, linked to its page (the stores' and TCGplayer's own photo, hotlinked as everywhere). */
export function productFigure(id: number): string {
  const p = products().find((x) => x.id === id);
  if (!p || !p.image) return "";
  return `<figure style="margin:1.25rem 0;text-align:center"><a href="/card/${p.slug}"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(shortName(p.name))}" width="200" height="200" loading="lazy" decoding="async" style="margin:0 auto;max-height:240px;width:auto"></a><figcaption style="font-size:.85rem;opacity:.75">${escapeHtml(shortName(p.name))}: TCGplayer market ${money(refCents(p.id))}</figcaption></figure>`;
}

/** Facts that take a game id: "carbMedian:swu", "carbMin:swu", "carbMax:swu", "carbSets:swu", "dearestOld:fab" (name of the dearest box).
 *  A missing game or empty list gives an empty string. */
function factArg(key: string): string {
  const [k, id] = key.split(":");
  if (k.startsWith("buy")) return buyFact(k, id);
  const v = variantPairs(id, "Carbonite");
  const r = v.map((x) => x.ratio).sort((a, b) => a - b);
  const one = (x: number | undefined) => (x == null ? "" : `${x.toFixed(1)}×`);
  switch (k) {
    case "carbMedian": return r.length ? one(median(r)) : "";
    case "carbMin": return one(r[0]);
    case "carbMax": return one(r[r.length - 1]);
    case "carbSets": return String(v.length);
    case "boxStockMin": { const b = setBoxRows(id); return b.length ? String(Math.min(...b.map((x) => x.stock))) : ""; }
    case "boxDearest": { const b = setBoxRows(id).slice().sort((a, c) => c.ref - a.ref)[0]; return b ? escapeHtml(shortName(b.p.name)) : ""; }
    case "boxDearestPrice": { const b = setBoxRows(id).slice().sort((a, c) => c.ref - a.ref)[0]; return b ? money(b.ref) : ""; }
    case "boxDearestMonths": { const b = setBoxRows(id).slice().sort((a, c) => c.ref - a.ref)[0]; return b?.months != null ? String(b.months) : ""; }
    case "boxCheapest": { const b = setBoxRows(id).slice().sort((a, c) => a.ref - c.ref)[0]; return b ? escapeHtml(shortName(b.p.name)) : ""; }
    case "boxCheapestPrice": { const b = setBoxRows(id).slice().sort((a, c) => a.ref - c.ref)[0]; return b ? money(b.ref) : ""; }
    case "boxCount": return String(setBoxRows(id).length);
    default: return "";
  }
}

// ---- By the case (2026-12-29): what a sealed case costs per box beside the cheapest single box ----

/** The cheapest US$ price someone can order today: a US store's or TCGplayer's own listing, never eBay or Amazon. */
const usOrderLow = (id: number, preorder: boolean): number | null => {
  const xs = priceOf(id).offers.filter((o) => o.market === "US" && o.currency === "USD" && o.inStock && !o.stale && o.cents > 0 && (preorder || !o.preorder) && o.source !== "ebay" && o.source !== "amazon").map((o) => o.cents);
  return xs.length ? Math.min(...xs) : null;
};

export interface CaseRow { kase: Product; box: Product; set: string; setSlug: string; rel: string; upcoming: boolean; boxes: number; caseCents: number; perBox: number; boxCents: number | null }

/** One game's booster box cases someone in the US can order today, newest set first. Only where the boxes in a case are known. */
export function caseRows(lineId: string): CaseRow[] {
  const line = lineOf(lineId);
  if (!line) return [];
  const out: CaseRow[] = [];
  for (const box of products()) {
    const s = setById(box.setId);
    if (box.sealedType !== "Booster Box" || s?.line !== line.id) continue;
    const kase = caseFor(box, productsInSet(box.setId), () => true);
    const boxes = kase ? boxesInCase(kase, line) : null;
    const upcoming = !!s.upcoming;
    const caseCents = kase ? usOrderLow(kase.id, upcoming) : null;
    if (!kase || !boxes || !caseCents) continue;
    out.push({ kase, box, set: s.name, setSlug: s.slug, rel: s.releasedOn ?? "", upcoming, boxes, caseCents, perBox: perBoxCents(caseCents, boxes), boxCents: usOrderLow(box.id, upcoming) });
  }
  return out.sort((a, b) => b.rel.localeCompare(a.rel));
}

export function caseTable(lineId: string): string {
  const rows = caseRows(lineId);
  if (!rows.length) return "";
  const gap = (r: CaseRow) => {
    if (r.boxCents == null) return "no single box today";
    const d = r.boxCents - r.perBox;
    return d > 0 ? `case is ${money(d)} less a box` : d < 0 ? `case is ${money(-d)} more a box` : "the same";
  };
  const tr = rows
    .map((r) => `<tr><td><a href="/card/${r.kase.slug}">${escapeHtml(r.set)}</a>${r.upcoming ? " (pre-order)" : ""}</td><td><b>${money(r.caseCents)}</b></td><td>${money(r.perBox)}</td><td>${r.boxCents == null ? "—" : `<a href="/card/${r.box.slug}">${money(r.boxCents)}</a>`}</td><td>${gap(r)}</td></tr>`)
    .join("");
  return `<table><thead><tr><th>Set</th><th>Case of ${rows[0].boxes}</th><th>Per box in the case</th><th>Cheapest single box</th><th>Case against box</th></tr></thead><tbody>${tr}</tbody></table>`;
}

/** One sentence: the newest released set's case today, per box and against the cheapest single box. */
export function caseAnswer(lineId: string): string {
  const r = caseRows(lineId).find((x) => !x.upcoming);
  if (!r) return "";
  const day = dayOf(meta()?.updatedAt);
  const against = r.boxCents == null ? "" : r.boxCents > r.perBox ? `, against ${money(r.boxCents)} for the cheapest single box` : `, while the cheapest single box is ${money(r.boxCents)}`;
  return `A sealed <a href="/card/${r.kase.slug}">${escapeHtml(r.set)}</a> case of ${r.boxes} costs ${money(r.caseCents)} ${day ? `on ${day}` : "today"}: ${money(r.perBox)} a box${against} (US prices, before shipping).`;
}
