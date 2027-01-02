// The quick view's answer for a single card (/api/quick/s~<game>~<set>~<card>), in the same shape as a sealed product's, so the
// one QuickView panel draws both (owner, 2026-12-07: "everything uses tcgprices.app quickview"). Server only.
import { amazonSearchUrls } from "@/lib/affiliate";
import { cardValue, dayIndex, tcgplayerCardUrl } from "./cards";
import { meta } from "@/lib/data";
import { windowPoints } from "@/lib/history-access";
import { freeLows, recordedByMarket } from "@/lib/history-chart";
import { readHistory, readSet, readSets, readStoreHistory, setBySlug, shownGame } from "./store";
import { cardEbayQuery, cardOffers, EPOCH_OFFSET, parseSingleQv, toSeries } from "./model";
import { cardImage } from "./format";

export async function singleQuick(slug: string) {
  const k = parseSingleQv(slug);
  const g = k && shownGame(k.game);
  const set = g && setBySlug(g.slug, k.set);
  const c = set ? readSet(g.slug, set.slug).find((x) => x.s === k!.card) : null;
  if (!g || !set || !c) return null;
  const [pts, lows] = await Promise.all([readHistory(g.slug, set.slug, c.id), readStoreHistory(g.slug, set.slug, c.id)]);
  const day = readSets(g.slug).generatedAt.slice(0, 10);
  const through = (day ? dayIndex(day) : 0) + EPOCH_OFFSET;
  const storeLows = lows.length ? { US: toSeries(lows) } : {};
  return {
    id: c.id,
    offers: cardOffers(g, set, c),
    fx: meta()?.fx ?? { USD: 1 }, // the day's rates, so a non-US market's US reference converts truly
    // The free 7 days only (lib/history-access.ts); a member's browser asks /api/price-history for the rest.
    history: windowPoints(toSeries(pts), through),
    lows: freeLows(storeLows, through),
    recorded: recordedByMarket(storeLows, through),
    through,
    ebayQuery: cardEbayQuery(g, set, c),
    tcgUrl: `https://www.tcgplayer.com/product/${c.id}`,
    amazon: amazonSearchUrls(cardEbayQuery(g, set, c)),
    name: `${c.n}${c.no ? ` ${c.no}` : ""}`,
    sub: [g.name, set.name, c.r].filter(Boolean).join(" · "),
    img: cardImage(c.id, 400),
    value: cardValue(c.p),
    // The set's other cards at TCGplayer under the photo (owner, 2026-12-28), dearest first, each at its market price.
    ads: {
      ebay: {},
      tcgplayer: readSet(g.slug, set.slug)
        .map((x) => ({ x, v: cardValue(x.p) ?? 0 }))
        .filter(({ x, v }) => x.id !== c.id && v >= 100)
        .sort((a, b) => b.v - a.v)
        .slice(0, 5)
        .map(({ x, v }) => ({ id: x.id, slug: x.s, name: `${x.n}${x.no ? ` ${x.no}` : ""}`, image: cardImage(x.id, 200), cents: v, currency: "USD", url: tcgplayerCardUrl(x.id), ref: v })),
    },
    adSearch: { ebayQuery: cardEbayQuery(g, set, c), tcgplayerUrl: `https://www.tcgplayer.com/search/all/product?q=${encodeURIComponent(set.name)}&view=grid` },
    marketPrice: true,
  };
}

/** A single card's full daily series at the shops that stock it, for a member's chart (/api/price-history/s~<game>~<set>~<card>). */
export async function singleLows(slug: string) {
  const k = parseSingleQv(slug);
  const g = k && shownGame(k.game);
  const set = g && setBySlug(g.slug, k.set);
  const c = set ? readSet(g.slug, set.slug).find((x) => x.s === k!.card) : null;
  if (!g || !set || !c) return null;
  const lows = await readStoreHistory(g.slug, set.slug, c.id);
  const day = readSets(g.slug).generatedAt.slice(0, 10);
  return { through: (day ? dayIndex(day) : 0) + EPOCH_OFFSET, lows: lows.length ? { US: toSeries(lows) } : {} };
}
