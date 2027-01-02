// The first line under a page's heading: today's answer in one sentence (owner, 2026-12-22, AEO: "we need to focus"). Free ChatGPT
// answers from its own index, which keeps a page's address, its title and about 200 characters from the heading on, and nine in ten of
// those answers open no page at all. So whatever stands here is what an assistant knows of the page. On the pre-order, set, game and
// singles pages it was "Every TCG store we track with a … listing"; now it is what is cheapest, where, on which day, and who checked.
//
// Every number is one the page already shows. A store is a store: never TCGplayer, eBay or Amazon (NOT_A_STORE, lib/hub-snippet.ts), and
// "cheapest" is always "in US stores", never "in the US": a TCGplayer seller often asks less, and the same page's table says so. TCGplayer's
// own price is named as TCGplayer's. A price is in its market's own currency, never converted. A single card's figure is TCGplayer's market
// price and says so. Our name stands early in the lines of pages whose title does not carry it: an answer can only credit a name it was given.
// Pure (tests/answer-lines.test.ts); drawn, in the visitor's own market, by components/AnswerLine.tsx.
import { SITE } from "@/site.config";
import { partsText, type MarketLines, type Part } from "@/lib/answer-parts";
import { money } from "@/lib/format";
import { NOT_A_STORE, type HubItem } from "@/lib/hub-snippet";
import { orderable } from "@/lib/product-page";
import { longDate } from "@/lib/preorders";
import { CURRENCY, MARKETS, type Market, type Offer } from "@/lib/site-types";

const PLACE: Record<Market, { place: string; adjective: string }> = {
  US: { place: "the US", adjective: "US" },
  UK: { place: "the UK", adjective: "UK" },
  CA: { place: "Canada", adjective: "Canadian" },
  AU: { place: "Australia", adjective: "Australian" },
  EU: { place: "Europe", adjective: "European" },
  SG: { place: "Singapore", adjective: "Singapore" },
};
/** "US$149.97", "£119.95": the page serves six markets, so a dollar always says whose. */
const amount = (cents: number, currency = "USD") => `${currency === "USD" ? "US" : ""}${money(cents, currency)}`;
const price = (cents: number, currency = "USD"): Part => ({ price: amount(cents, currency) });
/** The day of an ISO time ("2026-12-21T23:56:51Z" -> "21 December 2026"); null when it cannot be read, never guessed. */
export const dayOf = (iso: string | null | undefined): string | null => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) && Number.isFinite(Date.parse(iso)) ? longDate(iso.slice(0, 10)) : null);
const onDay = (day: string | null): Part[] => (day ? [" on ", { date: day }] : [" today"]);
const checkedBy = (day: string | null): Part[] => [`, checked by ${SITE.name}`, ...onDay(day), ": "];
const list = (items: Part[][]): Part[] => items.flatMap((x, i) => (i ? [", ", ...x] : x));
const count = (n: number) => n.toLocaleString("en-US");

/** The market's orderable store rows, cheapest first: `pre` false = in stock only, true = pre-orders (an unreleased set's every row is one). */
const storeRows = (offers: readonly Offer[], market: Market, pre: boolean): Offer[] =>
  offers.filter((o) => o.market === market && o.currency === CURRENCY[market] && orderable(o) && !!o.preorder === pre && !NOT_A_STORE.has(o.source)).sort((a, b) => a.cents - b.cents);
/** TCGplayer's own row in the market, as the price table shows it: a marketplace, so it is only ever "on TCGplayer". */
const tcgplayerRow = (offers: readonly Offer[], market: Market): Offer | undefined =>
  offers.find((o) => o.source === "tcgplayer" && o.market === market && o.currency === CURRENCY[market] && orderable(o));

/** What people ask for first; every other type (loose packs among them) after these. */
const ASKED_FOR = ["Booster Box", "Elite Trainer Box", "Bundle", "Starter Deck", "Structure Deck", "Commander Deck", "Collection", "Tin", "Deck", "Deck Display", "Case"];
const rank = (type: string): number => ASKED_FOR.indexOf(type) + 1 || ASKED_FOR.length + 1;
/** The product people mean by a type: the booster box, not the Collector, Double Pack or mini one filed beside it. */
const PLAIN = /^(?:play )?(?:booster (?:box|display|pack)|bundle|elite trainer box|starter deck)(?: \[1st edition\])?$/i;

interface Row { type: string; label: string; cents: number }

/** One row per type, what people ask for first: the plain product when the set has it open, else the cheapest. */
export function askedFirst<T extends Pick<Row, "type" | "label" | "cents">>(rows: readonly T[], n = 2): T[] {
  const best = [...new Set(rows.map((x) => x.type))].map((type) => {
    const of = rows.filter((x) => x.type === type);
    const plain = of.filter((x) => PLAIN.test(x.label));
    return [...(plain.length ? plain : of)].sort((a, b) => a.cents - b.cents)[0];
  });
  return best.sort((a, b) => rank(a.type) - rank(b.type) || a.cents - b.cents).slice(0, n);
}

/** A product's name without its set: "Star Trek - Play Booster Display" in Star Trek -> "Play Booster Display". The whole name when in doubt. */
export function withoutSet(name: string, set: string): string {
  const at = set ? name.toLowerCase().indexOf(set.toLowerCase()) : -1;
  if (at < 0 || (at > 0 && !/[:–—-]\s*$/.test(name.slice(0, at)))) return name;
  const rest = name.slice(at + set.length);
  const label = rest.replace(/^[\s:–—-]+/, "").trim();
  return !label || !/^[\s:–—-]/.test(rest) || /^\d/.test(label) ? name : label;
}

/** The set's booster box as people mean it: the plain one, never the Collector or Double Pack beside it; else the cheapest. */
export function plainBox<T extends { name: string; sealedType: string | null; tcgCents: number | null }>(products: readonly T[], set: string): T | null {
  const rows = products.flatMap((p) => (p.sealedType === "Booster Box" && p.tcgCents ? [{ p, type: "Booster Box", label: withoutSet(p.name, set), cents: p.tcgCents }] : []));
  return askedFirst(rows, 1)[0]?.p ?? null;
}

/** What an assistant's index keeps of a page, counted from its heading (the note at the top). */
const KEPT = 200;
/**
 * A line starts by saying again what its page is about, to be quotable alone. Where the heading's name said twice pushes the first price past
 * what an index keeps, `bare` starts it: the heading right above has said the name.
 */
const fitted = (heading: string, named: string, bare: string, rest: Part[]): Part[] => {
  const upToPrice = rest.slice(0, rest.findIndex((x) => typeof x !== "string" && "price" in x) + 1);
  return [`${heading} ${named}${partsText(upToPrice)}`.length <= KEPT ? named : bare, ...rest];
};

export interface AnswerProduct {
  /** The product's short name, as its tile shows it. */
  name: string;
  sealedType: string | null;
  tcgCents: number | null;
  /** The product's offers as its page shows them (lib/product-page.ts productOffers). */
  offers: readonly Offer[];
}
export interface SetInput {
  /** The set in its game's words ("Pokémon Flowing Fists", lib/game-seo.ts setPhrase) and its bare name, as products carry it. */
  phrase: string;
  set: string;
  /** The heading of the page the line is for. */
  heading: string;
  upcoming: boolean;
  products: readonly AnswerProduct[];
  day: string | null;
}

/**
 * /sets/<set> and /preorders/<set>: the cheapest booster box and Elite Trainer Box (or what the set has), never the store that has it.
 * With no store in the market, TCGplayer's market price (what copies lately sold for), and that no store does.
 */
export function setAnswer(i: SetInput, market: Market): Part[] {
  const m = PLACE[market];
  const typed = i.products.flatMap((p) => (p.sealedType && p.sealedType !== "Other" ? [{ ...p, type: p.sealedType }] : []));
  // The type alone ("Booster Box") names a product only when the set has one of it; else its own name does, without the set's.
  const several = new Set(typed.filter((p) => typed.some((q) => q !== p && q.type === p.type)).map((p) => p.type));
  const labelOf = (p: (typeof typed)[number]) => (several.has(p.type) ? withoutSet(p.name, i.set) : p.type);
  const top = askedFirst(
    typed.flatMap((p): Row[] => {
      const o = storeRows(p.offers, market, false)[0] ?? (i.upcoming ? storeRows(p.offers, market, true)[0] : undefined);
      return o ? [{ type: p.type, label: labelOf(p), cents: o.cents }] : [];
    }),
  );
  const what = i.upcoming ? "pre-orders" : "prices";
  const state = i.upcoming ? "open for pre-order" : "in stock";
  if (top.length) return fitted(i.heading, `Cheapest ${i.phrase} ${what}`, `Cheapest ${what}`, [` in ${m.adjective} stores`, ...checkedBy(i.day), ...list(top.map((x) => [`${x.label} `, price(x.cents, CURRENCY[market])])), "."]);
  const ref = askedFirst(typed.flatMap((p) => (p.tcgCents ? [{ type: p.type, label: labelOf(p), cents: p.tcgCents }] : [])), 1)[0];
  const sold = "TCGplayer's market price";
  if (ref) return fitted(i.heading, `${sold} for ${i.phrase}`, sold, [...onDay(i.day), `: ${ref.label} `, price(ref.cents), `. No ${m.adjective} store ${SITE.name} checks has any of it ${state}.`]);
  return [`${SITE.name} found no ${m.adjective} store with ${i.phrase} ${state}`, ...onDay(i.day), "."];
}

/** /preorders: the three releases the most stores take orders for, each at its cheapest booster box. */
export function preordersAnswer(sets: readonly SetInput[], market: Market): Part[] {
  const rows = sets.flatMap((s) => {
    const rowsOf = (p: AnswerProduct) => [...storeRows(p.offers, market, false), ...storeRows(p.offers, market, true)];
    const boxes = s.products.flatMap((p) => (p.sealedType === "Booster Box" && rowsOf(p).length ? [{ type: p.sealedType, label: withoutSet(p.name, s.set), cents: rowsOf(p)[0].cents }] : []));
    const box = askedFirst(boxes, 1)[0];
    return box ? [{ phrase: s.phrase, cents: box.cents, stores: new Set(s.products.flatMap((p) => rowsOf(p).map((o) => o.source))).size }] : [];
  });
  const top = rows.sort((a, b) => b.stores - a.stores).slice(0, 3);
  if (!top.length) return [];
  return [`Cheapest booster box pre-orders in ${PLACE[market].adjective} stores`, ...checkedBy(sets[0].day), ...list(top.map((r) => [`${r.phrase} `, price(r.cents, CURRENCY[market])])), "."];
}

export interface GameInput {
  short: string;
  items: readonly HubItem[];
  /** The one product type the page is about (/games/<game>/<type>); left out, the first type people ask for that is in stock. */
  type?: string;
  day: string | null;
  today: string;
}
/** "booster box", but "Illumineer's Trove" keeps its capitals. */
const typeWord = (type: string) => (/[A-Z].*'/.test(type) ? type : type.toLowerCase());

/** /games/<game> and /games/<game>/<type>: the cheapest booster box in stock (or the type asked for), and how many there are. */
export function gameAnswer(i: GameInput, market: Market): Part[] {
  const m = PLACE[market];
  const out = i.items.filter((x) => !x.upcoming && !!x.releasedOn && x.releasedOn <= i.today && !!x.sealedType && (i.type ? x.sealedType === i.type : x.sealedType !== "Other"));
  const open = out.flatMap((x): Row[] => {
    const o = storeRows(x.best, market, false)[0];
    return o ? [{ type: x.sealedType as string, label: x.name, cents: o.cents }] : [];
  });
  const first = askedFirst(open, 1)[0];
  if (!first) {
    if (!i.type) return [];
    const newest = out.filter((x) => x.tcgCents).sort((a, b) => b.releasedOn!.localeCompare(a.releasedOn!))[0];
    return [
      `${SITE.name} found no ${i.short} ${typeWord(i.type)} in stock at a store in ${m.place}`,
      ...onDay(i.day),
      ".",
      ...(newest ? [` TCGplayer's market price for the newest, ${newest.name}: `, price(newest.tcgCents!), "."] : []),
    ];
  }
  const same = open.filter((x) => x.type === first.type).sort((a, b) => a.cents - b.cents);
  const low = same[0];
  return [
    `Cheapest ${i.short} ${typeWord(low.type)} in stock in ${m.adjective} stores`,
    ...checkedBy(i.day),
    `${low.label}, `,
    price(low.cents, CURRENCY[market]),
    ".",
    ...(same.length > 1 ? [` ${count(same.length)} are in stock, up to `, price(same[same.length - 1].cents, CURRENCY[market]), "."] : []),
  ];
}

export interface ProductInput {
  name: string;
  upcoming: boolean;
  offers: readonly Offer[];
  day: string | null;
  /** The day a store was last read, when known (lib/store-checked.ts). */
  dayRead: (o: Offer) => string | null;
}

/**
 * /card/<product>: the cheapest store that can send it now (else its cheapest pre-order), on the day that store was read, with TCGplayer's
 * price beside it when that is lower: the table below calls that row the best price, and one page never says two things. With no store in
 * the market it is TCGplayer's price that answers, and only then a store abroad.
 *
 * The heading ("<name> price") stands right above and the line says the name again, to be quotable alone. A long name said twice pushes
 * the price out of what an index keeps (1,180 of 5,051 products, 2026-12-22), so then the heading's is enough.
 */
export function productAnswer(i: ProductInput, market: Market): Part[] {
  const best = (m: Market) => storeRows(i.offers, m, false)[0] ?? storeRows(i.offers, m, true)[0];
  const heading = `${i.name} price`;
  const o = best(market);
  const tcg = tcgplayerRow(i.offers, market);
  if (o) {
    const cheapest = `Cheapest ${o.preorder ? "pre-order" : "in-stock"} price`;
    const under: Part[] = tcg && tcg.cents < o.cents ? [" (", price(tcg.cents, tcg.currency), " on TCGplayer)"] : [];
    return fitted(heading, `${cheapest} for ${i.name}`, cheapest, [` in ${PLACE[market].adjective} stores`, ...checkedBy(i.dayRead(o) ?? i.day), price(o.cents, o.currency), ...under, ", before shipping."]);
  }
  const state = i.upcoming ? "open for pre-order" : "in stock";
  const other = MARKETS.flatMap((m) => best(m) ?? [])[0];
  const abroad: Part[] = other ? [` In ${PLACE[other.market].place}: `, price(other.cents, other.currency), "."] : [];
  if (tcg) return fitted(heading, `${i.name} on TCGplayer`, "On TCGplayer", [...checkedBy(i.dayRead(tcg) ?? i.day), price(tcg.cents, tcg.currency), `, before shipping. No ${PLACE[market].adjective} store we check has it ${state}.`, ...abroad]);
  const none = (whose: string) => `${SITE.name} found no ${whose}store with ${i.name} ${state}`;
  if (other) return [none(`${PLACE[market].adjective} `), ...onDay(i.day), ".", ...abroad];
  return [none(""), ...onDay(i.day), i.offers.some(orderable) ? ", only marketplace sellers." : "."];
}

/** A product as the lists weigh it (lib/home-line.ts): its set in the game's words, its name without the set, its offers. */
export interface WantedBox { phrase: string; label: string; offers: readonly Offer[] }
const nameOf = (b: Pick<WantedBox, "phrase" | "label">): string => `${b.phrase} ${b.label}`.trim();

/** The next store asks at most a fifth more: a price far under every other store's is the likeliest to be a misread listing. */
const BACKED = 1.2;
/** The market's cheapest store row in stock and whether a second store asks about the same; null when it stands far below the next one. */
export function lowest(offers: readonly Offer[], market: Market): { o: Offer; sure: boolean } | null {
  const [o, next] = storeRows(offers, market, false).filter((x, k, all) => all.findIndex((y) => y.source === x.source) === k);
  return !o || (next && next.cents > o.cents * BACKED) ? null : { o, sure: !!next };
}
/** A store's price worth naming by itself: its market's cheapest store asks at most a fifth less. */
export function nearLowest(o: Offer, offers: readonly Offer[]): boolean {
  const low = lowest(offers, o.market);
  return !!low && o.cents <= low.o.cents * BACKED;
}

/**
 * The home page, /sealed, /sealed/<type> and the compare page: the product people open most that a store in the market has in stock, one for
 * each of three games. Where there is only one to name, its store too. Of a game's three most opened the plain one speaks for it, and one
 * that a second store backs goes before one a single store has. Never "the cheapest box": that is often a listing filed as the wrong product.
 */
export function wantedAnswer(games: readonly (readonly WantedBox[])[], market: Market, day: string | null): Part[] {
  const top = games
    .flatMap((boxes) => {
      const open = boxes.flatMap((b) => { const low = lowest(b.offers, market); return low ? [{ ...b, ...low }] : []; });
      const sure = open.filter((b) => b.sure);
      const first = (sure.length ? sure : open).slice(0, 3);
      return first.find((b) => PLAIN.test(b.label)) ?? first[0] ?? [];
    })
    .slice(0, 3)
    .map((b) => ({ name: nameOf(b), cents: b.o.cents }));
  if (!top.length) return [];
  const where = `in ${PLACE[market].adjective} stores`;
  if (top.length === 1) return [`Cheapest ${top[0].name} ${where}`, ...checkedBy(day), price(top[0].cents, CURRENCY[market]), "."];
  return [`Cheapest ${where}`, ...checkedBy(day), ...list(top.map((x) => [`${x.name} `, price(x.cents, CURRENCY[market])])), "."];
}

/** /restocks: what people open most of what came back to a store in the last days and is still there, at about its lowest price. */
export function restocksAnswer(back: readonly { name: string; cents: number; }[], market: Market, day: string | null): Part[] {
  if (!back.length) return [];
  return [`Back in stock in ${PLACE[market].adjective} stores`, ...checkedBy(day), ...list(back.slice(0, 2).map((x) => [`${x.name} `, price(x.cents, CURRENCY[market])])), "."];
}

/** /tools/deal-finder: the US store deal people want most, under TCGplayer's market price like every row of the tool. */
export function dealAnswer(d: { name: string; cents: number; pct: number } | null, day: string | null): Part[] {
  return d ? ["Top US deal", ...checkedBy(day), `${d.name}, `, price(d.cents), `, ${d.pct}% under TCGplayer's market price.`] : [];
}

export interface Moved { name: string; cents: number; change: number }
const moved = (m: Moved): Part[] => [`${m.name}, ${m.change < 0 ? "down" : "up"} ${Math.abs(m.change).toFixed(1)}% to `, price(m.cents)];
/** /movers: what TCGplayer's market price rose and fell most in seven days, as the page's first rows show it. */
export function moversAnswer(up: Moved | null, down: Moved | null, day: string | null): Part[] {
  if (!up) return [];
  return ["Biggest riser this week", ...checkedBy(day), ...moved(up), ...(down ? ["; biggest faller, ", ...moved(down)] : []), " (TCGplayer market price)."];
}
/** /hot-100: the chart's number one. Short: the chart itself starts on a phone's first screen. */
export const hotAnswer = (top: Moved, day: string): Part[] => ["Week to ", { date: day }, ". Biggest price rise: ", ...moved(top), "."];

export interface SaleDeal { market: Market; name: string; cents: number; pct: number }
/** /boxing-day, /january-sales and /lunar-new-year: the deal people want most in each of the page's first three countries, in the page's order. */
export function saleAnswer(deals: readonly SaleDeal[], day: string | null): Part[] {
  if (!deals.length) return [];
  const each = deals.map((d, i): Part[] => [`${i ? "; " : ""}in ${PLACE[d.market].place}, ${d.name} `, price(d.cents, CURRENCY[d.market]), ` (${d.pct}% under${i ? "" : " the store median"})`]);
  return ["Top deals", ...checkedBy(day), ...each.flat(), "."];
}

/** A shop whose own name ends in a full stop ("Geek & Co.") ends the sentence with it: one, never two. */
function oneStop(parts: readonly Part[]): Part[] {
  const joined: Part[] = [];
  for (const p of parts) {
    const last = joined[joined.length - 1];
    if (typeof p === "string" && typeof last === "string") joined[joined.length - 1] = last + p;
    else joined.push(p);
  }
  return joined.map((p) => (typeof p === "string" ? p.replace(/(?<!\.)\.\.(?=\s|$)/g, ".") : p));
}

/** One line per market, for components/AnswerLine.tsx to pick from. A market with nothing to say is left out. */
export function byMarket(line: (market: Market) => Part[]): MarketLines {
  return Object.fromEntries(MARKETS.map((m) => [m, oneStop(line(m))] as const).filter(([, parts]) => parts.length > 0));
}

/** /singles/<game>/<set>: the set's most valuable card, and how many are worth US$20 or more. */
export function singlesSetAnswer(i: { set: string; game: string; top: { name: string; cents: number } | null; over20: number; cards: number; day: string | null }): Part[] {
  if (!i.top) return [`${SITE.name} lists all ${count(i.cards)} ${i.game} cards in ${i.set}. TCGplayer has no recent sale of any`, ...onDay(i.day), "."];
  return [
    `Most valuable ${i.game} ${i.set} card`,
    ...onDay(i.day),
    `: ${i.top.name}, `,
    price(i.top.cents),
    " at TCGplayer's market price.",
    i.over20 > 1 ? ` ${count(i.over20)} of its ${count(i.cards)} cards are worth US$20 or more.` : "",
  ].filter((p) => p !== "");
}

/** /singles: the most valuable card of each of the first three games, each game named: the three are no ranking of every game's cards. */
export function singlesHomeAnswer(tops: readonly { game: string; name: string; set: string; cents: number }[], day: string | null): Part[] {
  if (!tops.length) return [];
  return ["Most valuable card by game", ...onDay(day), ", at TCGplayer's market price: ", ...tops.flatMap((t, i): Part[] => [`${i ? "; " : ""}${t.game}, ${t.name} (${t.set}) `, price(t.cents)]), "."];
}

/** /singles/<game>: the game's most valuable card, and how many cards are priced. */
export function singlesGameAnswer(i: { game: string; top: { name: string; set: string; cents: number } | null; cards: number; sets: number; day: string | null }): Part[] {
  const all = `${count(i.cards)} cards in ${count(i.sets)} set${i.sets === 1 ? "" : "s"}`;
  if (!i.top) return [`${SITE.name} lists ${i.game} prices for ${all}, at TCGplayer's market price`, ...onDay(i.day), "."];
  return [`Most valuable ${i.game} card`, ...onDay(i.day), `: ${i.top.name} (${i.top.set}), `, price(i.top.cents), ` at TCGplayer's market price. ${all}, priced every day.`];
}

/** /singles/<game>/<set>/<card>: the cheapest US store with the card, beside TCGplayer's figure; nothing when no store has it. */
export function singleStoreAnswer(i: { name: string; offers: readonly Offer[]; day: string | null }): Part[] {
  const rows = storeRows(i.offers, "US", false);
  if (!rows.length) return [];
  const n = new Set(rows.map((o) => o.source)).size;
  return [`Cheapest Near Mint ${i.name} at a US store`, ...onDay(i.day), ": ", price(rows[0].cents), n > 1 ? `, one of ${count(n)} with it in stock.` : "."];
}

/** The first line of /market: how many products the shops have and what the week did to their prices (lib/market-board.ts). */
export function marketAnswer(v: { inStock: number; tracked: number; tally: { compared: number; cheaper: number; dearer: number } | null }, m: Market, day: string | null): Part[] {
  const { place } = PLACE[m];
  const start = [`${SITE.name} found `, ...(v.inStock ? [`${v.inStock} of ${v.tracked} sealed ${SITE.gameShort} products in stock at shops in ${place}`] : [`no sealed ${SITE.gameShort} product in stock at the shops it checks in ${place}`]), ...onDay(day)];
  return v.tally ? [...start, `: ${v.tally.cheaper} cost less than a week ago and ${v.tally.dearer} cost more.`] : [...start, "."];
}
