// eBay Browse API: the cheapest live Buy It Now listing for the products worth
// a call.
//
// THE BUDGET. One eBay developer app (5,000 Browse calls a day) is shared by
// Lorcana Compare, Gundam Compare and YGO Compare: SITE.ebay.dailyBudget each,
// 4,500 in all, leaving 500 spare (1,500 each from the owner's 2026-10-26
// split; since 2026-10-28 Lorcana and Gundam 1,150, YGO 2,200). Cyberpunk
// Compare runs the same code on its own app (owner, 2026-11-01). The
// app's remaining count (Developer Analytics API, free) is shared too, so each
// site also keeps ITS OWN count in data/state/ebay-usage.json and stops at its
// share, whichever limit comes first. The sites run at different hours
// (SITE.ebay.runHourUtc: Lorcana 06, YGO 12, Gundam 18 UTC) so none starves
// another mid-run.
//
// WHAT GETS A CALL (planEbayRefresh, pure and tested):
//   1. Every sealed product, whatever its price (pre-orders with no TCGplayer
//      price included), and every card the market prices at
//      SITE.ebay.minPriceUsd ($10) or more. Under that a buyer saves cents.
//      (Owner, 2026-10-25: $20 → $10, and all sealed.)
//   2. Each eligible product has a refresh interval set by value: $100+ daily,
//      $50–100 every 2 days, $20–50 every 4 days. Demand (affiliate clicks in
//      the last 30 days), chase rarities, booster boxes and new or upcoming
//      sets shorten it.
//   3. Products that are due are ranked by value × demand × how overdue they
//      are, and the budget is spent from the top. Anything left over refreshes
//      not-yet-due products in the same order.
//   4. A share of the budget goes to the UK and Australian eBay sites, for the
//      highest-ranked products only.
//   5. The US comes first (owner, 2026-11-01): its calls are planned and run
//      before any other market's, so a quota stop mid-run cuts the UK and
//      Australia, never the US, and any slots the other markets leave unused
//      go back to the US's next-ranked products.
import { ebayQueryOf, lineOfSet } from "@/lib/lines";
import { SITE } from "@/site.config";
import { EBAY_CAMPAIGN_ID } from "@/lib/affiliate";
import type { Market, Offer, Product, SetInfo } from "@/lib/site-types";
import { hasEditions, markersAgree, numbersInTitle, printingOf, rarityAgrees, rarityPatterns, titleEdition } from "./match";
import { listingNames, refusedTitle, type ListingNames } from "./ebay-title";
import { tokens } from "@/lib/slug";
import type { EbayBand } from "./sanity";
import { sealedTypeOf } from "./tcgcsv";
import { NATIVE_LANGUAGE_LINES } from "./wrong-product";
import { shortName } from "@/lib/names";

// Local sellers only (visitor feedback on WargameCompare, 2026-10-31: overseas sellers' postage made "a lot of wasted
// clicks"): `country` limits the search to items located in and delivered to the market's own country, and `zip` (a
// central postcode) lets eBay quote real postage there. A listing whose postage eBay does not state is never kept.
export const MARKETPLACE: Partial<Record<Market, { id: string; currency: string; country: string; zip: string }>> = {
  US: { id: "EBAY_US", currency: "USD", country: "US", zip: "64101" },
  UK: { id: "EBAY_GB", currency: "GBP", country: "GB", zip: "B1 1AA" },
  AU: { id: "EBAY_AU", currency: "AUD", country: "AU", zip: "2000" },
  CA: { id: "EBAY_CA", currency: "CAD", country: "CA", zip: "M5V 2T6" },
};

/** The Browse filter: Buy It Now, in the price window when there is one, from a seller in the market's own country.
 *  The floor is 60% of the market price (2026-11-06: a $29.99 listing passed under the old 50% floor on a $57.90 booster
 *  box; sealed product that cheap is a single pack, a mini box or not real). */
export function searchFilter(market: Market, ref: number | null): string {
  const mp = MARKETPLACE[market]!;
  return [
    "buyingOptions:{FIXED_PRICE}",
    ...(ref == null ? [] : [`price:[${Math.max(1, Math.floor(ref * 0.6))}..${Math.ceil(ref * 3)}]`, `priceCurrency:${mp.currency}`]),
    `itemLocationCountry:${mp.country}`,
    `deliveryCountry:${mp.country}`,
  ].join(",");
}

/** The end-user context: our campaign and sub-id, and the buyer's location so eBay quotes postage to it. */
export function endUserContext(market: Market, reference: string): string {
  const mp = MARKETPLACE[market]!;
  return `affiliateCampaignId=${EBAY_CAMPAIGN_ID},affiliateReferenceId=${reference},contextualLocation=${encodeURIComponent(`country=${mp.country},zip=${mp.zip}`)}`;
}

/** Share of the daily budget per eBay site. */
export const MARKET_SHARE: Partial<Record<Market, number>> = { US: 0.75, UK: 0.125, AU: 0.125 };

export interface EbayStateEntry {
  at: string; // last checked
  offer: Offer | null;
}
/** productId → market → last result */
export type EbayState = Record<string, Partial<Record<Market, EbayStateEntry>>>;

export interface PlanInput {
  products: Product[];
  refUsdCents: Map<number, number | null>;
  clicks30d: Map<number, number>;
  newSetIds: Set<number>;
  state: EbayState;
  budget: number;
  now: Date;
  /** The sealed coverage plan (planSealedCoverage); defaults to SITE.sealedOnly. */
  sealedOnly?: boolean;
}

export interface PlannedCall {
  product: Product;
  market: Market;
  score: number;
  due: boolean;
}

export function intervalHours(usd: number, clicks: number, boosted: boolean): number {
  let h = usd >= 100 ? 24 : usd >= 50 ? 48 : 96;
  if (clicks >= 10) h = Math.min(h, 24);
  else if (clicks >= 3) h = Math.min(h, 48);
  if (boosted) h = Math.max(24, h / 2);
  return h;
}

export function planEbayRefresh(input: PlanInput): { calls: PlannedCall[]; eligible: number } {
  if (input.sealedOnly ?? SITE.sealedOnly) return planSealedCoverage(input);
  const minCents = SITE.ebay.minPriceUsd * 100;
  const ranked: { product: Product; score: number; interval: number }[] = [];
  for (const p of input.products) {
    const known = input.refUsdCents.get(p.id);
    if (p.kind === "card" && (known == null || known < minCents)) continue;
    if (p.kind === "sealed" && p.sealedType === "Insert") continue;
    // Sealed with no market price yet (pre-orders) ranks as a $50 product.
    const ref = known ?? 5000;
    const clicks = input.clicks30d.get(p.id) ?? 0;
    const chase = !!p.rarity && SITE.chaseRarities.includes(p.rarity);
    const box = p.kind === "sealed" && /Booster Box|Case|Trove/.test(p.sealedType ?? "");
    const fresh = input.newSetIds.has(p.setId);
    const boosted = chase || box || fresh;
    const value = Math.log10(ref / 100);
    const demand = 1 + Math.log2(1 + clicks);
    const boost = (chase ? 1.3 : 1) * (box ? 1.4 : 1) * (fresh ? 1.5 : 1);
    // Sealed refreshes at least every two days, whatever its price.
    const interval = p.kind === "sealed" ? Math.min(48, intervalHours(ref / 100, clicks, boosted)) : intervalHours(ref / 100, clicks, boosted);
    ranked.push({ product: p, score: Math.max(0.5, value) * demand * boost, interval });
  }
  ranked.sort((a, b) => b.score - a.score);

  const calls: PlannedCall[] = [];
  const usLeft: PlannedCall[] = [];
  // The US first, whatever order MARKET_SHARE is written in.
  const markets = (Object.entries(MARKET_SHARE) as [Market, number][]).sort((a, b) => Number(b[0] === "US") - Number(a[0] === "US"));
  for (const [market, share] of markets) {
    const slots = Math.floor(input.budget * share);
    // Secondary markets only look at the top of the ranking.
    const pool = market === "US" ? ranked : ranked.slice(0, Math.max(slots * 2, 50));
    const withAge = pool.map((r) => {
      const last = input.state[r.product.id]?.[market]?.at;
      const ageH = last ? (input.now.getTime() - new Date(last).getTime()) / 3_600_000 : Infinity;
      const overdue = Math.min(3, ageH / r.interval);
      return { ...r, due: ageH >= r.interval, priority: r.score * (Number.isFinite(overdue) ? overdue : 3) };
    });
    withAge.sort((a, b) => Number(b.due) - Number(a.due) || b.priority - a.priority);
    withAge.forEach((r, i) => {
      // A not-due product checked in the last 12 hours is never worth a call.
      const last = input.state[r.product.id]?.[market]?.at;
      if (!r.due && last && input.now.getTime() - new Date(last).getTime() < 12 * 3_600_000) return;
      const call = { product: r.product, market, score: r.priority, due: r.due };
      if (i < slots) calls.push(call);
      else if (market === "US") usLeft.push(call);
    });
  }
  // Slots the other markets could not use go to the US's next-ranked products,
  // planned right after the US's own share so they run before the UK and AU.
  const spare = Math.max(0, input.budget - calls.length);
  if (spare && usLeft.length) {
    const usCount = calls.filter((c) => c.market === "US").length;
    calls.splice(usCount, 0, ...usLeft.slice(0, spare));
  }
  return { calls, eligible: ranked.length };
}

// ── Sealed coverage (owner, 2026-11-06; region split 2026-11-10) ─────────────
// A sealed-only site spends its whole budget on sealed product, in EVERY eBay market it has (US, UK, Canada and
// Australia), not the US first with a small share left for two others: "we can just cover more of that product".
// About 1,200 sealed products × 4 markets = 4,800 pairs against 2,200 calls a day.
//
// The region split (owner, 2026-11-10: "whatever you recommend"): the US has 77% of visitors and every eBay dollar
// (A$44.24 in the 30 days to 11 Nov), Australia 26 visitors on 558 calls a day. So EVERY US product is searched every
// day (about 1,223 calls), first, with no ceiling; the other markets get at most a daily ceiling each
// (SEALED_MARKET_CEILING: Canada 400, the UK 300, Australia 277 of 2,200), booster boxes, cases and new sets every
// 48 h and the rest every 72 h, due pairs first by value × demand × how overdue × the market's weight. Calls a ceiling
// leaves unspent (a day the US needs fewer) go to the most overdue remaining pairs, so none is wasted. Never a pair
// checked in the last 12 hours.

/** A sealed product's re-check interval in one market, in hours. The US: every product, every day. */
export function sealedIntervalHours(market: Market, boosted: boolean): number {
  if (market === "US") return 24;
  return boosted ? 48 : 72;
}

/** How much a market's visitors weigh against the US's, for the order in which due pairs are spent. */
export const SEALED_MARKET_WEIGHT: Partial<Record<Market, number>> = { US: 1, CA: 0.6, UK: 0.5, AU: 0.3 };

/** Each non-US market's daily ceiling in calls out of a full 2,200 budget (scaled to a smaller one). The US has none. */
export const SEALED_MARKET_CEILING: Partial<Record<Market, number>> = { CA: 400, UK: 300, AU: 277 };
const CEILING_OF = 2200;

export function planSealedCoverage(input: PlanInput): { calls: PlannedCall[]; eligible: number } {
  const markets = (Object.keys(SEALED_MARKET_WEIGHT) as Market[]).filter((m) => MARKETPLACE[m]);
  const pairs: (PlannedCall & { priority: number })[] = [];
  let eligible = 0;
  for (const p of input.products) {
    if (p.kind !== "sealed" || p.sealedType === "Insert") continue;
    eligible++;
    const ref = input.refUsdCents.get(p.id) ?? 5000; // a pre-order with no market price ranks as a $50 product
    const clicks = input.clicks30d.get(p.id) ?? 0;
    const box = /Booster Box|Case|Trove/.test(p.sealedType ?? "");
    const fresh = input.newSetIds.has(p.setId);
    const score = Math.max(0.5, Math.log10(ref / 100)) * (1 + Math.log2(1 + clicks)) * (box ? 1.4 : 1) * (fresh ? 1.5 : 1);
    for (const market of markets) {
      const interval = sealedIntervalHours(market, box || fresh);
      const last = input.state[p.id]?.[market]?.at;
      const ageH = last ? (input.now.getTime() - new Date(last).getTime()) / 3_600_000 : Infinity;
      if (ageH < 12) continue; // checked in the last 12 hours: never worth a call
      const overdue = Number.isFinite(ageH) ? Math.min(3, ageH / interval) : 3;
      const priority = score * overdue * (SEALED_MARKET_WEIGHT[market] ?? 0.5);
      pairs.push({ product: p, market, score: priority, due: ageH >= interval, priority });
    }
  }
  const budget = Math.max(0, input.budget);
  // The US first, every product (a run a few minutes early still counts: 12 hours or more is due enough).
  const us = pairs.filter((c) => c.market === "US").sort((a, b) => Number(b.due) - Number(a.due) || b.priority - a.priority);
  const chosen = us.slice(0, budget);
  // Then the other markets, due first, each up to its ceiling; then anything left, most overdue first.
  const rest = pairs.filter((c) => c.market !== "US").sort((a, b) => Number(b.due) - Number(a.due) || b.priority - a.priority);
  const used: Partial<Record<Market, number>> = {};
  const over: typeof rest = [];
  for (const c of rest) {
    if (chosen.length >= budget) break;
    const ceiling = Math.round((budget * (SEALED_MARKET_CEILING[c.market] ?? 0)) / CEILING_OF);
    if ((used[c.market] ?? 0) >= ceiling) {
      over.push(c);
      continue;
    }
    used[c.market] = (used[c.market] ?? 0) + 1;
    chosen.push(c);
  }
  for (const c of over) {
    if (chosen.length >= budget) break;
    chosen.push(c);
  }
  // US calls run first, so a quota stop mid-run costs the smaller markets, never the US.
  return { calls: chosen.map(({ priority: _p, ...c }) => c), eligible };
}

// ── API ─────────────────────────────────────────────────────────────────────

export function ebayCredentials(): { id: string; secret: string } | null {
  const id = process.env.EBAY_CLIENT_ID;
  const secret = process.env.EBAY_CLIENT_SECRET;
  return id && secret ? { id, secret } : null;
}

export async function ebayToken(): Promise<string> {
  const c = ebayCredentials();
  if (!c) throw new Error("EBAY_CLIENT_ID / EBAY_CLIENT_SECRET not set");
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${c.id}:${c.secret}`).toString("base64")}`,
    },
    body: "grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope",
  });
  if (!res.ok) throw new Error(`eBay token: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

/** The app's remaining Browse calls today (shared by both sites), or null. */
export async function ebayRemaining(token: string): Promise<number | null> {
  try {
    const res = await fetch(
      "https://api.ebay.com/developer/analytics/v1_beta/rate_limit/?api_name=browse&api_context=buy",
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) return null;
    const d = (await res.json()) as {
      rateLimits?: { resources?: { name: string; rates?: { remaining: number }[] }[] }[];
    };
    for (const rl of d.rateLimits ?? [])
      for (const r of rl.resources ?? []) if (/item_summary|buy\.browse$/.test(r.name)) return r.rates?.[0]?.remaining ?? null;
    return null;
  } catch {
    return null;
  }
}

export interface ItemSummary {
  title: string;
  price?: { value: string; currency: string };
  shippingOptions?: { shippingCost?: { value: string; currency?: string } }[];
  itemLocation?: { country?: string };
  itemWebUrl: string;
  itemAffiliateWebUrl?: string;
  buyingOptions?: string[];
  condition?: string;
  categories?: { categoryId: string }[];
}

const JUNK = /\b(proxy|custom|orica|fan ?made|replica|lot of|lot|set of \d+|bundle of \d+|choose|pick|you pick|select|playset|x[2-9]|[2-9]x|graded|slab|gem ?mint|misprint|miscut|crimped|empty|opened|digital|code card|sleeve|sleeves|playmat|binder|deck box)\b/i;
// Graded copies: "PSA 10", "PSA10", "P SA10", "BGS 9.5", "CGC", "TAG 10", "ACE 10".
const GRADED = /\b(p\s?sa|bgs|cgc|tag|ace|sgc|beckett)\s?-?\d{1,2}(\.5)?\b|\b(psa|bgs|cgc|beckett|sgc)\b/i;
// Non-English copies, in the ways sellers write them.
const FOREIGN_LISTING = /\b(japanese|japan|jpn|jpy|jap|jp|ja|thai|indonesian?|chinese|simplified chinese|traditional chinese|korean|french|german|deutsch|italian|italiano|spanish|español|portuguese|brazil(?:ian)?|asia|asian)\b|\(jp\)|\[jp\]|日本|中文/i;

// The same for a game whose catalogue IS another language's (TCGplayer's Pokémon Japan): "Japanese" names the product there, and
// it was refused until 2026-12-22, so 91 of its 131 products had no eBay price and a Thai box could take a Japanese one's place.
const OTHER_PRINT = /\b(english|eng|thai|indonesian?|chinese|chn|cn|korean|kor|kr|french|german|deutsch|italian|italiano|spanish|español|portuguese)\b|中文/i;

/** "OP-09", "BT-24", "PRB-01": letters, a hyphen and at most two digits, the way sellers write a set's code. */
const SET_CODE = /(?<![A-Z0-9-])[A-Z]{2,4}-\d{1,2}(?![A-Z0-9]|-\d)/gi;

// SITE.setEditions (Cyberpunk TCG's Beta and Retail): each set's edition
// word, filled by useSetEditions() before a pass. Empty for other games.
const setEdition = new Map<number, string>();
// Multi-game sites (SITE.lines): each set's game, for its eBay search words.
const setLine = new Map<number, SetInfo>();
export function useSetEditions(sets: SetInfo[]): void {
  setEdition.clear();
  setLine.clear();
  for (const s of sets) if (s.line) setLine.set(s.id, s);
  const words = new Set((SITE.setEditions ?? []).map((e) => e.word));
  if (!words.size) return;
  for (const s of sets) {
    const w = tokens(s.name).find((t) => words.has(t));
    if (w) setEdition.set(s.id, w);
  }
}
export const editionOfProduct = (p: Product): string | null => setEdition.get(p.setId) ?? null;

// The catalogue's own names, so a title can be read as another product or another set (lib/import/ebay-title.ts). Filled by
// useListingNames() before a pass, from the products that have a page; without it only the title's own words are read.
let names: ListingNames | null = null;
export function useListingNames(products: Product[], sets: SetInfo[]): void {
  names = listingNames(products, sets, SITE.lines);
}

export function queryFor(p: Product): string {
  // Variant words in parentheses ("(LR+)", "(Enchanted)") are left out: sellers
  // word them differently, and listingMatches() tells the variants apart.
  let name = shortName(p.name).replace(/\([^)]*\)/g, " ").replace(/[[\]:,]/g, " ").replace(/['’]/g, "");
  // The default edition goes unnamed by most sellers ("Booster Box", not
  // "Retail Booster Box"); any other edition is named in the search.
  const ed = editionOfProduct(p);
  const def = SITE.setEditions?.find((e) => e.word === ed);
  if (ed) name = name.replace(new RegExp(`\\b${ed}\\b`, "ig"), " ");
  const edWord = ed && !def?.default ? ed : "";
  return `${ebayQueryOf(setLine.get(p.setId))} ${name} ${edWord} ${p.kind === "card" ? p.number ?? "" : ""}`.replace(/\s+/g, " ").trim();
}

// Bracketed qualifiers name a specific version: "(Store Tournament Winner
// Pack 01)", "(SDCC 2026)", "(Disney Cruise Promo)", "(Trans-Am)". At least
// half of their words must be in the listing, or a participation card (or a
// magazine promo) takes the winner card's price. Card numbers, rarity markers
// and finish words don't count; markersAgree() handles rarities.
const QUAL_SKIP = new Set(["foil", "holo", "holofoil", "cold", "enchanted", "iconic", "epic", "promo", "alt", "art", "parallel", "sp", "the", "of", "and", "a"]);
const ABBREV: Record<string, string[]> = { ntc: ["newtype", "challenge"], wcs: ["world", "championship"], wc: ["world", "championship"], stw: ["store", "tournament", "winner"] };
export function qualifiersAgree(productName: string, title: Set<string>, rarity: string | null = null): boolean {
  const have = new Set(title);
  for (const t of title) for (const w of ABBREV[t] ?? []) have.add(w);
  for (const m of productName.matchAll(/\(([^)]*)\)/g)) {
    // "(Quarter Century Secret Rare)" or "(PCR)" is the rarity itself: rarityAgrees() judges it.
    const q = m[1].trim().toLowerCase();
    if (rarity && (q === rarity.toLowerCase() || (SITE.rarityAliases?.[rarity] ?? []).some((a) => a.toLowerCase() === q))) continue;
    // Pure numbers ("2026", "Pack 01", "Season 1") vary in how sellers write
    // them, so only words count.
    const words = tokens(m[1]).filter((t) => !QUAL_SKIP.has(t) && !/\d/.test(t) && !/^(lr|r|u|c)\+*$/.test(t) && !/\+/.test(t));
    if (!words.length) continue;
    if (words.filter((w) => have.has(w)).length / words.length < 0.5) return false;
  }
  return true;
}

let rarities: ReturnType<typeof rarityPatterns> | null | undefined;
const sellerRarities = () =>
  rarities === undefined ? (rarities = SITE.rarityMustAgree ? rarityPatterns(SITE.rarityOrder, SITE.rarityAliases) : null) : rarities;

// ─── Cases (visitor feedback 2026-11-07, an eBay seller, on MTG Compare) ─────
// A 120-pack sleeved case was a six-box case's cheapest offer there, "26% below
// the median". A case listing is refused when it is a single item in a case
// ("Acrylic Case", "Sealed W/ Case", "Display Case for …"), part of a case
// ("Half Case", "Open Case"), sleeved packs on a box case, another product's
// case (a Trove case on a Booster Box Case page), or states box counts none of
// which is the case's (SITE.caseUnits).
const CASE_ITEM = /\bacrylic\b|\bprotector\b|\b(?:w\/|with)\s*(?:an?\s+)?(?:acrylic\s+|protective\s+|magnetic\s+)?case\b|\bdisplay\s+case\s+for\b|\bhalf\s+case\b|\bopen(?:ed)?\s+case\b/i;
const CASE_X = /(?<![\d.])\b(\d{1,2})\s*x\b(?!\s*\d)|\bx\s*(\d{1,2})\b/gi;
const CASE_NAMED = /\bcase\s+of\s+(?:x\s*)?(\d{1,2})\b|(?<![\d.])\b(\d{1,2})\s*(?:(?:booster|sealed)\s+){0,2}(?:boxes|displays)\b|(?<![\d.])\b(\d{1,2})[\s-]box\b|\bcase\s*\((\d{1,2})\)/gi;

const CASE_PACKS = /\b(\d{2,3})\s*(?:x\s*)?(?:(?:sleeved|booster)\s*)*(?:packs?|boosters)\b/gi;

/** A Booster Box Case's boxes (SITE.caseUnits) or packs (SITE.casePacks), or null when not known. */
export function caseUnitsOf(p: Product, c: number | Record<string, number> | undefined = SITE.caseUnits): number | null {
  if (c == null || !/\bbooster\s+(?:box|display)\s+case\b|\bbooster\s+case\b/i.test(p.name)) return null;
  if (typeof c === "number") return c;
  const line = setLine.get(p.setId)?.line;
  return line ? c[line] ?? null : null;
}

/** Is this listing, for a case product, not that case? */
export function wrongCase(p: Product, title: string, units = caseUnitsOf(p), packs = caseUnitsOf(p, SITE.casePacks)): boolean {
  if (p.kind !== "sealed" || !/\bcase\b/i.test(p.name)) return false;
  if (CASE_ITEM.test(title)) return true;
  if (/\bsleeved\b/i.test(title) && !/\bsleeved\b/i.test(p.name)) return true;
  // "36x … Booster Pack (Case)" on a tin or box case: loose packs, not the case.
  if (/\b\d{1,3}\s*x\s.*\bbooster\s+packs?\b/i.test(title) && !/\bpacks?\b/i.test(p.name)) return true;
  // The case's contents must be the product's: "Case of 4 Boxes … Illumineers Trove" is not a Booster Box Case.
  // "Elite Trainer 10-Box Case" is a case of Elite Trainer Boxes: the count goes too.
  // A "Booster Case" that says nothing of packs is a case of booster boxes (a sleeved one was judged above); the hundreds of
  // packs in it are its own count ("Booster Case 216 Packs").
  const inner = (s: string) => {
    const t = s.replace(/\b\d{3}\s*(?:x\s*)?(?:booster\s+)?packs?\b/gi, " ").replace(/\bcases?\b|\b\d+[\s-]*(?=box)/gi, " ").replace(/\s+/g, " ");
    const type = sealedTypeOf(t);
    return type === "Booster Pack" && !/\bpacks?\b|\bsleeved\b/i.test(t) ? "Booster Box" : type;
  };
  const want = inner(p.name);
  const got = inner(title);
  // ("Collection" is also a bare "10-Box Case": then the title says no kind, unless it says the word.)
  const kindless = got === "Other" || (got === "Collection" && (/\bcollection\b/i.test(p.name) || !/\bcollection\b/i.test(title)));
  if (want !== "Other" && !kindless && got !== want) return true;
  if (units) {
    const stated = [...title.matchAll(CASE_X), ...title.matchAll(CASE_NAMED)].map((m) => Number(m.slice(1).find((g) => g !== undefined))).filter((n) => n > 1);
    if (stated.length && !stated.includes(units)) return true;
  }
  if (packs) {
    const stated = [...title.matchAll(CASE_PACKS)].map((m) => Number(m[1])).filter((n) => n >= 40);
    if (stated.length && !stated.includes(packs)) return true;
  }
  return false;
}

/** Is this title's product of that kind? "Case fresh" and "from a sealed case" say where one box came from, not that it is a
 *  case; boosters by the box with no word of packs are a booster box too ("Extra Booster Heroines Edition Box EB03"); and what
 *  is inside is not what it is ("Premium Collection Box 5 Booster Packs", "Blister Eevee & Coin"). */
function typeAgrees(title: string, name: string): boolean {
  const want = sealedTypeOf(name);
  const t = title.replace(FROM_CASE, " ");
  const type = sealedTypeOf(t);
  if (type === want || (want === "Booster Box" && type === "Booster Pack" && /\bbox\b/i.test(t) && !/\bpacks?\b/i.test(t))) return true;
  // "Collector Boosters Box", "Draft Box": a box of the kind of booster the product's name says.
  const kind = want === "Booster Box" && type === "Collection" ? t.match(BOX_OF)?.[1] : undefined;
  if (kind && new RegExp(`\\b${kind}\\s+booster`, "i").test(name)) return true;
  // A product whose name says no type ("Draft Night", a Secret Lair) is a box or a set in a seller's words.
  if (want === "Other" && type === "Collection") return true;
  return want !== "Booster Pack" && want !== "Insert" && sealedTypeOf(t.replace(CONTENTS, " ")) === want;
}
const BOX_OF = /\b(play|collector|draft|set|jumpstart)\s+(?:boosters?\s+)?box\b/i;
const FROM_CASE = /\bcase[\s-]+fresh\b|\b(?:fresh\s+)?(?:from|out\s+of)\s+(?:an?\s+|the\s+)?(?:(?:new|fresh|sealed|factory)\s+)*case\b/gi;
const CONTENTS = /\b\d{1,3}\s*(?:x\s*)?(?:(?:play|collector|draft|set|sleeved)\s+)?booster(?:\s+(?:packs?|backs?))?\b|\bpromo\s+booster\b|\b(?:(?:metallic|metal|promo|foil)\s+)*coins?\b|\boversized\b|\bjumbo\s+cards?\b/gi;

/** Does an eBay listing title describe this product? */
export function listingMatches(p: Product, title: string): boolean {
  const native = NATIVE_LANGUAGE_LINES.has(setLine.get(p.setId)?.line ?? "");
  if (GRADED.test(title) || (native ? OTHER_PRINT : FOREIGN_LISTING).test(title)) return false;
  // A Beta box listing is never a Retail box's price, nor the other way round.
  const ed = editionOfProduct(p);
  if (ed && SITE.setEditions && titleEdition(title, SITE.setEditions) !== ed) return false;
  if (JUNK.test(title) && !(p.kind === "sealed" && /\bcase\b/i.test(p.name) && /\bcase\b/i.test(title) && !/sleeve|deck box|playmat/i.test(title)))
    return false;
  const have = new Set(tokens(title));
  if (p.kind === "card") {
    if (!p.number) return false;
    const nums = numbersInTitle(title, SITE.numberStyle);
    const want = numbersInTitle(p.number, SITE.numberStyle)[0] ?? p.number.toUpperCase();
    // Lorcana sellers often write only "207" — accept "#207" or " 207 " when the
    // set's total is absent, but never a different fraction.
    const bare = SITE.numberStyle === "fraction" ? p.number.split("/")[0] : null;
    // Promos are numbered "14" on TCGplayer and "14/P3", "14/D23" or "6/CC1"
    // by sellers: for a product number with no total, any fraction with the
    // same numerator counts.
    const promoStyle = SITE.numberStyle === "fraction" && !p.number.includes("/");
    const numOk = nums.length
      ? nums.includes(want) || (promoStyle && nums.some((n) => parseInt(n, 10) === parseInt(p.number!, 10)))
      : !!bare && new RegExp(`(^|[#\\s])0*${bare}($|\\s)`).test(title);
    if (!numOk) return false;
    // A title naming a second number ("MFC-000 ... YSYR-EN011") is a reprint
    // or a lot, and either way not certainly this printing.
    const same = (n: string) => n === want || (promoStyle && parseInt(n, 10) === parseInt(p.number!, 10));
    if (nums.some((n) => !same(n))) return false;
    const base = tokens(p.name.replace(/\([^)]*\)/g, " ")).filter((t) => t.length > 1);
    const ok = base.filter((t) => have.has(t)).length / Math.max(1, base.length);
    return ok >= 0.6 && markersAgree(p.name, p.rarity, title) && rarityAgrees(p, title, sellerRarities()) && qualifiersAgree(p.name, have, p.rarity);
  }
  if (p.sealedType === "Insert") return false;
  // A card number in the title is a single ("OP09-118"), and so is a bare set code with no product word: "Evil Box Magnificent
  // Maestros MAMS-EN" is a pre-order single, "Order Of Chaos Booster Box : ORCS-EN" is the box. A set's code with a hyphen is no
  // card number ("OP-09 Booster Box", "BT-24"): it was read as one until 2026-12-22, which refused 260 of the 419 eBay titles
  // One Piece's own site had matched to these products.
  if (numbersInTitle(title.replace(SET_CODE, " "), SITE.numberStyle).length) return false;
  if (/\b[A-Z0-9]{2,5}-EN(?![A-Z0-9])/.test(title) && !/booster|display|\btins?\b|deck|\bcase\b|\bpacks?\b/i.test(title)) return false;
  if (!typeAgrees(title, p.name)) return false;
  if (wrongCase(p, title)) return false;
  // A part of it, opened, damaged, another year or volume, another product or set named better (22 Dec 2026).
  if (refusedTitle(p, title, names)) return false;
  // "Deck ONLY - no bonus pack" is the opposite of a bonus-pack product.
  if (/bonus/i.test(p.name) && /\b(no|without|minus)\s+bonus|deck only|only deck/i.test(title)) return false;
  // With the catalogue's names loaded, refusedTitle() has judged the words that tell a product from another. Counting all of
  // them ("Drop", "Edition", "Traditional", "Elite Trainer Box" for "ETB") refused a right listing on a third of the products.
  if (names?.of.has(p.id)) return true;
  // "Booster Boxes" / "Packs" / "Decks" count as the singular.
  const sing = (t: string) => t.replace(/xes$/, "x").replace(/s$/, "").replace(/^volume$/, "vol");
  // "ST29" says the 29 of "Starter Deck 29: Egghead".
  const haveS = new Set([...have].flatMap((t) => [sing(t), t.match(/^[a-z]{1,4}0*(\d{1,3})$/)?.[1] ?? t]));
  const need = tokens(shortName(p.name)).filter((t) => t.length > 1 && !["disney", "the", "of"].includes(t) && t !== ed);
  return need.filter((t) => haveS.has(sing(t))).length / Math.max(1, need.length) >= 0.8;
}

/** What one search asks eBay for. `ref`: the price window's middle, in the marketplace's currency; null, no window (a pre-order). */
export function searchParams(p: Product, market: Market, ref: number | null): URLSearchParams {
  // Sealed searches the whole Collectible Card Games category (2536): cases,
  // decks, tins and gift sets are listed outside "Sealed Booster Boxes", and
  // listingMatches() decides what counts.
  const category = p.kind === "card" ? SITE.ebay.singlesCategoryId : "2536";
  return new URLSearchParams({
    q: queryFor(p),
    category_ids: category,
    // The language its seller filed it under, for a game whose Japanese box carries the same name (GameLine.ebayEnglish).
    ...(lineOfSet(setLine.get(p.setId))?.ebayEnglish ? { aspect_filter: `categoryId:${category},Language:{English}` } : {}),
    // Under half of market is far likelier a fake, a damaged or foreign copy
    // than a real bargain on a card this valuable.
    filter: searchFilter(market, ref),
    sort: "price",
    // One call whatever the number: the cheapest listings are where the parts, the lots and the fakes are, so 25 often
    // ended before the first right one (2026-12-22).
    limit: "50",
  });
}

export async function searchLowest(
  token: string,
  p: Product,
  market: Market,
  refUsdCents: number | null,
  fxUsd: number,
  /** What the product's own shops allow (sanity.ts ebayBand); a listing outside it is passed over for the next one. */
  band?: EbayBand,
): Promise<Offer | null> {
  const mp = MARKETPLACE[market];
  if (!mp) return null;
  // No market price yet (a pre-order): no price window, the matcher decides.
  const ref = refUsdCents == null ? null : (refUsdCents / 100) * fxUsd; // in the marketplace currency
  const res = await fetch(`https://api.ebay.com/buy/browse/v1/item_summary/search?${searchParams(p, market, ref)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "X-EBAY-C-MARKETPLACE-ID": mp.id,
      "X-EBAY-C-ENDUSERCTX": endUserContext(market, `${SITE.key}-${p.id}`),
    },
  });
  if (res.status === 429) throw Object.assign(new Error("eBay quota exhausted (429)"), { quota: true });
  if (!res.ok) throw new Error(`eBay search ${res.status}`);
  const d = (await res.json()) as { itemSummaries?: ItemSummary[] };
  return pickBest(p, market, d.itemSummaries ?? [], band);
}

/** eBay's own condition field, when the seller set one: a sealed product is new. "Ungraded" and "Graded" are single cards. */
const NOT_NEW = /\b(?:used|open(?:ed)?[\s-]*box|like new|pre-?owned|refurbished|parts|graded|ungraded|good|acceptable)\b/i;

/**
 * The cheapest delivered listing (item + postage) of one search: a local seller's (the search asks for them; a listing
 * that says it is elsewhere is skipped), and only with postage eBay states, so the row never hides a postage cost.
 */
export function pickBest(p: Product, market: Market, items: ItemSummary[], band?: EbayBand): Offer | null {
  const mp = MARKETPLACE[market];
  if (!mp) return null;
  let best: Offer | null = null;
  for (const it of items) {
    if (!it.price || it.price.currency !== mp.currency) continue;
    if (it.itemLocation?.country && it.itemLocation.country !== mp.country) continue;
    const shipCost = it.shippingOptions?.[0]?.shippingCost;
    if (!shipCost || shipCost.value == null || (shipCost.currency && shipCost.currency !== mp.currency)) continue;
    const shippingCents = Math.round(Number(shipCost.value) * 100);
    if (!Number.isFinite(shippingCents) || shippingCents < 0) continue;
    if (!listingMatches(p, it.title)) continue;
    // A sealed product never comes from the singles category: a pre-order
    // single titled "... Box ..." is still one card.
    if (p.kind === "sealed" && it.categories?.some((c) => c.categoryId === SITE.ebay.singlesCategoryId)) continue;
    if (p.kind === "sealed" && it.condition && NOT_NEW.test(it.condition)) continue;
    const cents = Math.round(Number(it.price.value) * 100);
    const total = cents + shippingCents;
    if (band && (total < band.min || total > band.max)) continue;
    if (!best || total < best.cents + (best.shippingCents ?? 0)) {
      best = {
        source: "ebay",
        market,
        currency: mp.currency,
        cents,
        shippingCents,
        inStock: true,
        url: it.itemAffiliateWebUrl || it.itemWebUrl,
        title: it.title,
        // Editions (1st / Unlimited) are told apart only where TCGplayer prices them.
        printing: p.kind === "card" && hasEditions(p.printings) ? printingOf(it.title, "", p.printings) : undefined,
      };
    }
  }
  return best;
}
