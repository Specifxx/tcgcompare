// The quick view's answer for a single card (/api/quick/s~<game>~<set>~<card>), in the same shape as a sealed product's, so the
// one QuickView panel draws both (owner, 2026-12-07: "everything uses tcgprices.app quickview"). Server only.
import { cardValue, dayIndex } from "./cards";
import { meta } from "@/lib/data";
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
  return {
    id: c.id,
    offers: cardOffers(g, set, c),
    fx: meta()?.fx ?? { USD: 1 }, // the day's rates, so a non-US market's US reference converts truly
    history: toSeries(pts),
    lows: lows.length ? { US: toSeries(lows) } : {},
    through: (day ? dayIndex(day) : 0) + EPOCH_OFFSET,
    ebayQuery: cardEbayQuery(g, set, c),
    tcgUrl: `https://www.tcgplayer.com/product/${c.id}`,
    amazon: null,
    name: `${c.n}${c.no ? ` ${c.no}` : ""}`,
    sub: [g.name, set.name, c.r].filter(Boolean).join(" · "),
    img: cardImage(c.id, 400),
    value: cardValue(c.p),
  };
}
