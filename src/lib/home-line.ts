// What the home page, /sealed, /sealed/<type>, the compare page, the sale pages, the Deal Finder, /movers, /hot-100 and /restocks open with
// (2026-12-22, AEO; DECISIONS.md, "The home page opens with prices" and "The list pages open with their answer"). ChatGPT's readers opened
// the home page more than any other page of the site, 55 times in the day we counted, and it said how many stores we read and never a price.
// The words are lib/answer-lines.ts's; this picks the products from today's data, the most opened first.
import { byMarket, dayOf, dealAnswer, hotAnswer, lowest, moversAnswer, nearLowest, restocksAnswer, saleAnswer, wantedAnswer, withoutSet, type Moved, type SaleDeal, type WantedBox } from "@/lib/answer-lines";
import type { MarketLines, Part } from "@/lib/answer-parts";
import { deals, meta, priceOf, productById, products, setById, storeDealsIn, worthFeaturing, type Mover, releaseSetOf } from "@/lib/data";
import { gameViews } from "@/lib/game-hubs";
import { seoSet, setPhrase } from "@/lib/game-seo";
import { heroGames } from "@/lib/hero-games";
import { HOME_DEMAND, rankBy, rankProducts } from "@/lib/home-demand";
import { lineOfSet } from "@/lib/lines";
import { shortName } from "@/lib/names";
import { readRestocks } from "@/lib/restocks";
import { CURRENCY, type Market, type Offer, type Product } from "@/lib/site-types";

/** "MTG Star Trek" and "Play Booster Display": what players call the set, then the product without it. A name that does not open with its set
 *  ("Unova Heavy Hitters Premium Collection", "Secret Lair Drop: Inked", "Armory Deck: Boltyn") says what it is by itself: the game alone goes
 *  before it, and no set is said twice. Read over all 5,061 products, 2026-12-22: only a name that is nothing but its type needs the set. */
function named(p: Product): Pick<WantedBox, "phrase" | "label"> {
  const short = shortName(p.name);
  const s = setById(p.setId);
  if (!s) return { phrase: "", label: short };
  const label = withoutSet(short, seoSet(s).name);
  return label === short && short !== p.sealedType ? { phrase: setPhrase({ ...s, name: short, code: "" }), label: "" } : { phrase: setPhrase(s), label };
}
const spoken = (p: Product): string => { const { phrase, label } = named(p); return `${phrase} ${label}`.trim(); };
const checkedDay = () => dayOf(meta()?.updatedAt);

/** The products people open most in each of the first `n` games, in the order the hero links them; never one that is not out yet. With
 *  `kinds`, the games take turns at them: the first a booster box, the second a pack, the third a case. */
function wantedLine(items: readonly Product[], n: number, kinds?: readonly string[]): MarketLines {
  const out = items.filter((p) => !releaseSetOf(p)?.upcoming);
  const games = gameViews();
  const groups = games.length > 1 ? heroGames(games, HOME_DEMAND, n).map((g, i) => out.filter((p) => lineOfSet(setById(p.setId))?.slug === g.line.slug && (!kinds || p.sealedType === kinds[i % kinds.length]))) : [out];
  const wanted = groups.map((g) => rankProducts(g).slice(0, 12).map((p): WantedBox => ({ ...named(p), offers: priceOf(p.id).offers })));
  const day = checkedDay();
  return byMarket((m) => wantedAnswer(wanted, m, day));
}

/** The home page, /sealed and the compare page: a box, a pack and a case (owner, 2027-01-01: "not just booster boxes"). Nine games, so a market
 *  where the first ones are sold out still has three. */
const HOME_KINDS = ["Booster Box", "Booster Pack", "Case"];
export const homeLine = (): MarketLines => wantedLine(products().filter((p) => p.kind === "sealed" && HOME_KINDS.includes(p.sealedType ?? "") && (p.sealedType === "Booster Pack" || worthFeaturing(p.id))), 9, HOME_KINDS);
/** /sealed/<type>: the same for one product type, of every game and at any price: a pack or a deck is never dear enough for the front page. */
export const typeLine = (items: readonly Product[]): MarketLines => wantedLine(items, Infinity);

/** The middle of a few stores moves with one wrong listing; of five or more it does not. */
const SURE_STORES = 5;
/** A deal worth naming is its market's cheapest store, a second store asks about the same, and nobody pays less on TCGplayer: 39% under the
 *  other stores is no deal where the same table has the box for a quarter less (Glorious Victors, 2026-12-22). */
function worthNaming(d: { p: Product; offer: Offer }, market: Market): boolean {
  const { offers } = priceOf(d.p.id);
  const low = lowest(offers, market);
  return !!low?.sure && low.o.cents === d.offer.cents && !offers.some((o) => o.source === "tcgplayer" && o.market === market && o.inStock && o.currency === low.o.currency && o.cents < low.o.cents);
}

/** The deals a sale page opens with, whose countries stand in the order its day matters in: what people want most, never the widest gap. A
 *  product is named once, so three countries say three things. `key` is the deal's row in the page's list ("US:706154", lib/sale-deals-data.ts). */
export function saleDeals(markets: readonly Market[]): (SaleDeal & { key: string })[] {
  const said = new Set<number>();
  return markets.flatMap((market) => {
    if (said.size >= 3) return [];
    const wanted = rankBy(storeDealsIn(market, 400, "sealed"), (d) => d.p).filter((d) => !said.has(d.p.id) && worthNaming(d, market));
    const d = wanted.find((x) => x.stores >= SURE_STORES) ?? wanted[0];
    if (!d) return [];
    said.add(d.p.id);
    return [{ key: `${market}:${d.p.id}`, market, name: spoken(d.p), cents: d.offer.cents, pct: d.saving }];
  });
}
export const saleLine = (top: readonly SaleDeal[]): Part[] => saleAnswer(top, checkedDay());

/** Past 45% under, a listing is far likelier the wrong product than a deal (lib/data.ts storeDealsIn). */
const MOST_UNDER = 45;
/** The Deal Finder: the US store deal people want most, a second store asking about the same. */
export function dealLine(): Part[] {
  const open = deals(400).filter((d) => d.offer.market === "US" && d.saving <= MOST_UNDER && !releaseSetOf(d.p)?.upcoming);
  const d = rankBy(open, (x) => x.p).find((x) => worthNaming(x, "US"));
  return dealAnswer(d ? { name: spoken(d.p), cents: d.offer.cents, pct: d.saving } : null, checkedDay());
}

const asMoved = (m: Pick<Mover, "p" | "cents" | "change">): Moved => ({ name: spoken(m.p), cents: m.cents, change: m.change });
/** /movers: the week's first riser and first faller, as its lists show them. */
export const moversLine = (w: { up: readonly Mover[]; down: readonly Mover[] }): Part[] => moversAnswer(w.up[0] ? asMoved(w.up[0]) : null, w.down[0] ? asMoved(w.down[0]) : null, checkedDay());
/** /hot-100: its number one on the chart's own day. */
export const hotLine = (top: { item: Product; cents: number; change: number }, day: string): Part[] => hotAnswer(asMoved({ ...top, p: top.item }), day);

const TWO_DAYS = 2 * 86_400_000;
/** /restocks: of the last two days' rows, what people open most and the same store still has at the same price. Two in five came back far
 *  dearer than another store sells them (2026-12-22: a US$129.99 box of US$73.99): the list has them, the line does not. */
export function restocksLine(): MarketLines {
  const file = readRestocks();
  if (!file) return {};
  const since = Date.parse(file.updatedAt) - TWO_DAYS;
  const back = file.events.flatMap((e) => {
    const p = Date.parse(e.t) >= since ? productById(e.p) : undefined;
    const offers = p ? priceOf(p.id).offers : [];
    const o = offers.find((x) => x.source === e.s && x.cents === e.c && x.inStock && !x.stale && !x.preorder && x.currency === CURRENCY[x.market]);
    return p && o && nearLowest(o, offers) ? [{ p, o }] : [];
  });
  const ranked = rankBy(back, (b) => b.p).filter((b, k, all) => all.findIndex((x) => x.p.id === b.p.id && x.o.market === b.o.market) === k);
  const day = checkedDay();
  return byMarket((m) => restocksAnswer(ranked.filter((b) => b.o.market === m).map((b) => ({ name: spoken(b.p), cents: b.o.cents })), m, day));
}
