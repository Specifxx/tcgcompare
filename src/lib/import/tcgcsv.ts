// TCGplayer catalogue and prices through TCGCSV (tcgcsv.com), which mirrors
// TCGplayer's catalog API as static JSON once a day (~20:00 UTC). No key, no
// quota: three requests per set.
import { normaliseGtin, uniqueGtins } from "../gtin";
import { SITE } from "@/site.config";
import { SITE_HOST } from "@/lib/site";
import type { Product, SetInfo, TcgPrice } from "@/lib/site-types";
import { slugify } from "@/lib/slug";
import { fetchJson, sleep } from "./http";
import { groupIsRead } from "./continuity";
import { cardNameOf, setNamesOf, type GameNames } from "./single-card";
import { setReleaseDay } from "../set-releases";

const BASE = "https://tcgcsv.com/tcgplayer";
// TCGCSV blocks browser-like User-Agents (HTTP 401, seen 2026-10-26) and asks
// each app to name itself.
export const TCGCSV_INIT: RequestInit = { headers: { "User-Agent": `${SITE.shortName}/1.0 (+https://${SITE_HOST})` } };

interface Group {
  groupId: number;
  name: string;
  abbreviation: string | null;
  publishedOn: string;
}
interface RawProduct {
  productId: number;
  name: string;
  imageUrl: string;
  /** 0 when TCGplayer has no photo: imageUrl is then still filled in, but the
   *  CDN answers 403 (whole reprint sets, ~8% of Yu-Gi-Oh!, seen 2026-10-27). */
  imageCount?: number;
  groupId: number;
  url: string;
  presaleInfo?: { isPresale: boolean; releasedOn: string | null };
  extendedData?: { name: string; value: string }[];
}
interface RawPrice {
  productId: number;
  lowPrice: number | null;
  midPrice: number | null;
  marketPrice: number | null;
  subTypeName: string;
}

const KEEP_ATTRS = new Set([
  "InkType",
  "CardType",
  "Cost Ink",
  "Property",
  "Classification",
  "Color",
  "Cost",
  "Level",
  "Trait",
  "Attack Points",
  "Hit Points",
  "Zone",
]);

// "Deck case" is a box to carry a deck in, except "Commander Deck Case" and the like: a sealed case of decks (card
// coverage fixer, 2026-11-24: the Star Trek and Nauctis Commander Deck Cases had no page).
const ACCESSORY =
  /\b(sleeves?|playmats?|play mat|game mat|duel(ist)? mat|deck box(es)?|(?<!(?:commander|starter|theme|challenger|structure|precon(?:structed)?) )deck case|card case|binders?|portfolios?|albums?|dice|dice set|life counter|counters?|tokens?|token pack|token card|code cards?|pins?|coins?|stickers?|posters?|plush|figures?|figurines?|keychains?|toploaders?|dividers?|storage box|puzzle|art cards?|art series|oversized|jumbo card|field center|energy markers?|damage counters?|lore card|ink drop|insert|rule ?book|empty (box|tin))\b/i;

/** What kind of sealed product a TCGplayer name is, for every game on the site. "Insert" is anything that is not
 *  sealed product to open (accessories, pack fillers). A site's own SITE.sealedTypes are checked first. */
export function sealedTypeOf(name: string): string {
  for (const [re, type] of SITE.sealedTypes ?? []) if (re.test(name)) return type;
  const n = name.toLowerCase();
  if (ACCESSORY.test(n)) return "Insert";
  if (/\bcase\b/.test(n)) return "Case";
  if (/elite trainer box|\betb\b/.test(n)) return "Elite Trainer Box";
  if (/pre-?release|build (&|and) battle/.test(n)) return "Prerelease";
  if (/deck display|decks? \[?display|display of \d+ (starter|structure|theme) decks?/.test(n)) return "Deck Display";
  // A display of decks whose name sits between the two words: "Starter Deck 37: The Desert Princess and the Pirates
  // Display", "Champion Deck (Vex) Display", "Trial Deck+ Display". Until 2026-11-29 these fell to \bdisplay\b below
  // and were typed booster boxes (about 75 products: the game hubs' "cheapest booster box" was a starter deck display).
  if (/\bdecks?\b.*\bdisplay\b/.test(n) && !/\bboosters?\b|\bbundles?\b|\btins?\b|collection/.test(n)) return "Deck Display";
  if (/booster bundle|\bbundle\b|fat pack/.test(n)) return "Bundle";
  if (/trove/.test(n)) return "Illumineer's Trove";
  if (/\bmega[- ]?tins?\b|\btins?\b/.test(n)) return "Tin";
  // "Extra Booster: One Piece Heroines Edition Box" is a booster box too (typed a pack until 2026-12-22).
  if (/booster (box|display)|\bdisplay\b|\bbooster box\b|\bbooster\b(?!.*\bpacks?\b).*\bbox$/.test(n)) return "Booster Box";
  if (/blister/.test(n)) return "Blister Pack";
  if (/commander deck/.test(n)) return "Commander Deck";
  if (/structure deck/.test(n)) return "Structure Deck";
  if (/starter (deck|set|kit)|start deck|trial deck|theme deck|battle deck|challenger deck|league battle|intro deck|welcome deck|blitz deck|armory deck|spotlight deck|planeswalker deck/.test(n)) return "Starter Deck";
  if (/special edition/.test(n)) return "Special Edition";
  if (/booster pack|sleeved booster|\bpack\b|\bbooster\b/.test(n)) return "Booster Pack";
  if (/collection|box set|gift|premium|collector'?s? (box|set)|\bset\b|\bbox\b|\bkit\b/.test(n)) return "Collection";
  if (/deck/.test(n)) return "Deck";
  return "Other";
}

/** A name that can only be boosters to open: it ends in "Booster Pack", "Booster Box", "Booster Display" or their case.
 *  TCGplayer sometimes puts a card's rarity on one ("Chromatic Ascension Booster Pack", rarity Common, 2026-12-22), and the
 *  focus reads a rarity on a sealed listing as a single card filed among them, so the pack never got a page. */
export function isBoosterName(name: string): boolean {
  return /\bbooster (?:pack|box|display)(?: case)?$/i.test(name.trim());
}

function cents(v: number | null | undefined): number | null {
  return v == null || !Number.isFinite(v) ? null : Math.round(v * 100);
}


/** `keepGroups`: groups read whatever their age (lib/import/continuity.ts groupsToKeep). */
export async function loadTcgcsv(now = new Date(), keepGroups: ReadonlySet<number> = new Set()): Promise<{
  sets: SetInfo[];
  products: Product[];
  tcg: Record<number, Record<string, TcgPrice>>;
  /** Games (SITE.lines ids) whose listing could not be read today, and how many single sets failed. */
  failedLines: string[];
  failedSets: number;
  /** What TCGplayer calls the cards (of the sets read) and the sets (all of them) of each game, by its SITE.lines id: the names a
   *  listing is read against to tell one card from the deck it came out of (lib/import/single-card.ts). */
  names: Map<string, GameNames>;
}> {
  const names = new Map<string, GameNames>();
  const namesOf = (line: string | undefined): GameNames => {
    const key = line ?? "";
    if (!names.has(key)) names.set(key, { cards: new Set(), sets: new Set() });
    return names.get(key)!;
  };
  const failedLines: string[] = [];
  let failedSets = 0;
  // One TCGplayer category, or one per game on a multi-game site (SITE.lines).
  const cats: { cat: number; line?: string }[] = SITE.lines?.length
    ? SITE.lines.map((l) => ({ cat: l.tcgcsvCategoryId, line: l.id }))
    : [{ cat: SITE.tcgcsvCategoryId }];
  const groups: (Group & { cat: number; line?: string })[] = [];
  // A set older than the focus reads (SITE.catalogFocus.groupMaxAgeMonths) is not fetched: thousands of old sets a
  // day would be requests TCGCSV serves for nothing. A group the last catalogue still has a page in, or a catch-all
  // group, is read whatever its date: dropping it would take live pages off the site.
  const oldest = SITE.catalogFocus ? now.getTime() - SITE.catalogFocus.groupMaxAgeMonths * 30.44 * 86_400_000 : -Infinity;
  for (const c of cats) {
    try {
      const all = (await fetchJson<{ results: Group[] }>(`${BASE}/${c.cat}/groups`, TCGCSV_INIT)).results;
      const recent = all.filter((g) => groupIsRead(g, oldest, keepGroups));
      console.log(`[tcgcsv] category ${c.cat}${c.line ? ` (${c.line})` : ""}: ${recent.length} of ${all.length} sets read`);
      for (const g of recent) groups.push({ ...g, ...c });
      for (const g of all) for (const n of setNamesOf(setNameOf(g.name))) namesOf(c.line).sets.add(n);
    } catch (e) {
      // One game's listing failing must not lose the other games; a single-game site still fails.
      if (!c.line) throw e;
      failedLines.push(c.line);
      console.warn(`[tcgcsv] category ${c.cat} (${c.line}) FAILED: ${(e as Error).message}`);
    }
    await sleep(150);
  }
  const sets: SetInfo[] = [];
  const products: Product[] = [];
  const tcg: Record<number, Record<string, TcgPrice>> = {};
  const usedSlugs = new Set<string>();
  const usedSetSlugs = new Set<string>();

  // Three sets at a time, each politely spaced; results are applied in the listing's order so slugs never depend on timing.
  const fetched = new Map<number, { prods: { results: RawProduct[] }; prices: { results: RawPrice[] } } | null>();
  const queue = groups.slice();
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (queue.length) {
        const g = queue.shift()!;
        try {
          const [prods, prices] = await Promise.all([
            fetchJson<{ results: RawProduct[] }>(`${BASE}/${g.cat}/${g.groupId}/products`, TCGCSV_INIT),
            fetchJson<{ results: RawPrice[] }>(`${BASE}/${g.cat}/${g.groupId}/prices`, TCGCSV_INIT),
          ]);
          fetched.set(g.groupId, { prods, prices });
        } catch (e) {
          if (!g.line) throw e;
          fetched.set(g.groupId, null);
          failedSets++;
          console.warn(`[tcgcsv] set ${g.groupId} ${g.name} FAILED: ${(e as Error).message}`);
        }
        await sleep(120);
      }
    }),
  );

  for (const g of groups) {
    const got = fetched.get(g.groupId);
    if (!got) continue;
    const { prods, prices } = got;
    g.name = setNameOf(g.name);
    const setSlug = uniqueSetSlug(g.name, g.line, usedSetSlugs);
    const released = setReleaseDay(g.groupId, g.publishedOn);
    sets.push({
      id: g.groupId,
      name: g.name,
      code: g.abbreviation || setSlug,
      slug: setSlug,
      releasedOn: released,
      productCount: prods.results.length,
      upcoming: !!released && new Date(released) > now,
      ...(g.line ? { line: g.line } : {}),
    });
    const printings = new Map<number, Set<string>>();
    for (const p of prices.results) {
      (tcg[p.productId] ??= {})[p.subTypeName] = {
        market: cents(p.marketPrice),
        low: cents(p.lowPrice),
        mid: cents(p.midPrice),
      };
      if (!printings.has(p.productId)) printings.set(p.productId, new Set());
      printings.get(p.productId)!.add(p.subTypeName);
    }
    for (const p of prods.results) {
      const ext = Object.fromEntries((p.extendedData ?? []).map((e) => [e.name, e.value]));
      const isCard = !!ext.Number;
      if (isCard || ext.CardType) {
        const card = cardNameOf(p.name);
        if (card) namesOf(g.line).cards.add(card);
      }
      // Sealed only: a card is never kept beyond its name, so it costs no slug and little memory (Magic alone lists 100,000).
      if (SITE.sealedOnly && isCard) continue;
      let slug = slugify(p.name) || String(p.productId);
      if (SITE.slugStyle === "name-number") {
        // Final slugs are settled below, from the whole listing at once.
        if (isCard) slug = `${slug}-${slugify(ext.Number)}`;
      } else {
        // On a multi-game site a name two products share takes its game's slug, then its set's.
        const game = g.line ? SITE.lines?.find((l) => l.id === g.line)?.slug : undefined;
        if (usedSlugs.has(slug) && game && !slug.startsWith(game)) slug = `${game}-${slug}`;
        if (usedSlugs.has(slug)) slug = `${slug}-${setSlug}`;
        if (usedSlugs.has(slug)) slug = `${slug}-${p.productId}`;
        usedSlugs.add(slug);
      }
      const attrs: Record<string, string> = {};
      for (const [k, v] of Object.entries(ext)) if ((KEEP_ATTRS.has(k) || SITE.extraAttrs?.includes(k)) && v) attrs[k] = String(v).replace(/<[^>]+>/g, "");
      products.push({
        id: p.productId,
        slug,
        name: p.name,
        kind: isCard ? "card" : "sealed",
        setId: g.groupId,
        number: ext.Number ?? null,
        rarity: ext.Rarity && ext.Rarity !== "None" && (isCard || !isBoosterName(p.name)) ? (SITE.rarityNames?.[ext.Rarity] ?? ext.Rarity) : null,
        attrs,
        sealedType: isCard ? null : sealedTypeOf(p.name),
        image: p.imageCount === 0 ? null : p.imageUrl || null,
        tcgUrl: p.url,
        printings: [...(printings.get(p.productId) ?? [])],
        ...(isCard ? {} : (() => { const upc = normaliseGtin(ext.UPC); return upc ? { upc } : {}; })()),
      });
    }
  }
  if (failedSets) console.warn(`[tcgcsv] ${failedSets} sets could not be read today`);
  fixRedatedSets(sets, products, now);
  sets.sort((a, b) => (b.releasedOn ?? "").localeCompare(a.releasedOn ?? ""));
  borrowImages(products);
  uniqueGtins(products);
  if (SITE.slugStyle === "name-number") settleSlugs(products, sets);
  // Sealed only (owner, 2026-11-06): cards are dropped AFTER every slug is settled, so a sealed product's slug is
  // exactly the one it had beside the cards (a slug never changes).
  if (SITE.sealedOnly) {
    const kept = products.filter((p) => p.kind === "sealed");
    for (const s of sets) s.productCount = kept.filter((p) => p.setId === s.id).length;
    return { sets, products: kept, tcg, failedLines, failedSets, names };
  }
  if (SITE.catalogMinCardCents) {
    const kept = applyCatalogFloor(products, sets, tcg, SITE.catalogMinCardCents, now);
    for (const s of sets) s.productCount = kept.filter((p) => p.setId === s.id).length;
    return { sets, products: kept, tcg, failedLines, failedSets, names };
  }
  return { sets, products, tcg, failedLines, failedSets, names };
}

/** TCGplayer's typos in a set's name, fixed before the slug is made (2026-11-24). A store titles the set correctly, so the
 *  matcher needs the real name, and the URL must be right before the set's page first goes live (URLs are frozen after).
 *  Only a set with no page yet may be added here. */
export const SET_NAME_FIXES: Readonly<Record<string, string>> = {
  "Immortal Pheonix": "Immortal Phoenix", // Konami: Immortal Phoenix (IMPH), 29 Jan 2027
};
export const setNameOf = (name: string): string => SET_NAME_FIXES[name.trim()] ?? name;

/** A set's URL slug: its name, and on a multi-game site the game's slug
 *  before it when two games share a set name ("promotion-cards"). */
export function uniqueSetSlug(name: string, line: string | undefined, used: Set<string>): string {
  let slug = slugify(name);
  // Single-game sites keep the plain name, exactly as before.
  if (!line) return slug;
  if (used.has(slug) && line) slug = `${slugify(SITE.lines?.find((l) => l.id === line)?.slug ?? line)}-${slug}`;
  let n = 2;
  const base = slug;
  while (used.has(slug)) slug = `${base}-${n++}`;
  used.add(slug);
  return slug;
}

/** TCGplayer sometimes moves an old group's publishedOn to today (18 Yu-Gi-Oh!
 *  groups, from 2004 promos to a 2025 reprint, all dated 2026-10-25), which
 *  made a 2020 reprint the "newest set" and kept every card in those sets past
 *  the catalogue floor. Product ids only grow, so a set's lowest product id
 *  dates it: a date in the last 60 days that is over a year after the median
 *  date of the five sets with the nearest lowest ids is replaced by that
 *  median. Older dates are left alone (promo groups gain new products for
 *  years), and so is any set too small to compare. */
export function fixRedatedSets(sets: SetInfo[], products: Product[], now: Date) {
  const minId = new Map<number, number>();
  for (const p of products) minId.set(p.setId, Math.min(minId.get(p.setId) ?? Infinity, p.id));
  const DAY = 86_400_000;
  const recent = (s: SetInfo) => !!s.releasedOn && Math.abs(now.getTime() - new Date(s.releasedOn).getTime()) < 60 * DAY;
  const ref = sets
    .filter((s) => s.releasedOn && minId.has(s.id) && !recent(s))
    .map((s) => ({ id: minId.get(s.id)!, date: s.releasedOn! }))
    .sort((a, b) => a.id - b.id);
  if (ref.length < 5) return;
  for (const s of sets) {
    const id = minId.get(s.id);
    if (id == null || !recent(s)) continue;
    const nearest = [...ref].sort((a, b) => Math.abs(a.id - id) - Math.abs(b.id - id)).slice(0, 5).map((r) => r.date).sort();
    const median = nearest[2];
    if (new Date(s.releasedOn!).getTime() - new Date(median).getTime() > 365 * DAY) {
      s.releasedOn = median;
      s.upcoming = false;
    }
  }
}

/** A card TCGplayer has no photo of takes the photo of another printing of
 *  the same card: same number and same name (a reprint shows the same art),
 *  the same rarity first. Without one it stays null and draws no <img>. */
export function borrowImages(products: Product[]) {
  const key = (p: Product) => `${p.number}|${p.name.replace(/\s*\([^)]*\)\s*$/, "").toLowerCase()}`;
  const donors = new Map<string, Product[]>();
  for (const p of products)
    if (p.kind === "card" && p.number && p.image) {
      if (!donors.has(key(p))) donors.set(key(p), []);
      donors.get(key(p))!.push(p);
    }
  for (const p of products) {
    if (p.image || p.kind !== "card" || !p.number) continue;
    const list = donors.get(key(p));
    if (list) p.image = (list.find((d) => d.rarity === p.rarity) ?? list[0]).image;
  }
}

/** "name-number" slugs: a slug two products share gets the rarity (cards) or
 *  the set (sealed), then the product id. Decided from the whole listing in a
 *  fixed order, so a product's slug doesn't depend on which others exist. */
export function settleSlugs(products: Product[], sets: SetInfo[]) {
  const setSlug = new Map(sets.map((s) => [s.id, s.slug]));
  const count = (key: (p: Product) => string) => {
    const n = new Map<string, number>();
    for (const p of products) n.set(key(p), (n.get(key(p)) ?? 0) + 1);
    return n;
  };
  const base = count((p) => p.slug);
  for (const p of products)
    if (base.get(p.slug)! > 1) p.slug = `${p.slug}-${slugify((p.kind === "card" ? p.rarity : setSlug.get(p.setId)) ?? "") || p.id}`;
  const second = count((p) => p.slug);
  for (const p of products) if (second.get(p.slug)! > 1) p.slug = `${p.slug}-${p.id}`;
}

/** Cards priced under the floor in every printing leave the catalogue, unless
 *  their set is new or upcoming (prices settle in the first weeks). Sealed
 *  always stays. */
export function applyCatalogFloor(
  products: Product[],
  sets: SetInfo[],
  tcg: Record<number, Record<string, TcgPrice>>,
  minCents: number,
  now: Date,
): Product[] {
  const fresh = new Set(
    sets.filter((s) => s.upcoming || (s.releasedOn && now.getTime() - new Date(s.releasedOn).getTime() < 120 * 86_400_000)).map((s) => s.id),
  );
  return products.filter((p) => {
    if (p.kind === "sealed" || fresh.has(p.setId)) return true;
    return Object.values(tcg[p.id] ?? {}).some((t) => (t.market ?? t.mid ?? t.low ?? 0) >= minCents);
  });
}

/** The headline USD price of a product: TCGplayer's MARKET price (what the card
 *  actually sells for), the lowest printing's; Normal printing first when it is
 *  priced. Never mid or low: with nothing sold those are one seller's asking
 *  price, and a $28,000 ask on a serial-numbered card topped every "most
 *  valuable" list, set value and trending row (BandaiCompare, 2026-11-03). A
 *  product with no market price has no reference and ranks nowhere. */
export function referenceCents(t: Record<string, TcgPrice> | undefined): number | null {
  if (!t) return null;
  const pick = (p: TcgPrice) => p.market ?? null;
  if (t.Normal && pick(t.Normal) != null) return pick(t.Normal);
  const vals = Object.values(t)
    .map(pick)
    .filter((v): v is number => v != null);
  return vals.length ? Math.min(...vals) : null;
}
