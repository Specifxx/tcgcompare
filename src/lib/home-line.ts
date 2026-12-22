// What the home page, /sealed and the sale pages open with (2026-12-22, AEO; DECISIONS.md, "The home page opens with prices"). ChatGPT's
// readers opened the home page more than any other page of the site, 55 times in the day we counted, and it said how many stores we read
// and never a price. The words are lib/answer-lines.ts's; this picks the products from today's data, the most opened first.
import { byMarket, dayOf, saleAnswer, wantedAnswer, withoutSet, type SaleDeal, type WantedBox } from "@/lib/answer-lines";
import type { MarketLines, Part } from "@/lib/answer-parts";
import { meta, priceOf, products, setById, storeDealsIn, worthFeaturing } from "@/lib/data";
import { gameViews } from "@/lib/game-hubs";
import { seoSet, setPhrase } from "@/lib/game-seo";
import { heroGames } from "@/lib/hero-games";
import { HOME_DEMAND, rankBy, rankProducts } from "@/lib/home-demand";
import { lineOfSet } from "@/lib/lines";
import { shortName } from "@/lib/names";
import { storeName } from "@/lib/share";
import type { Market, Product } from "@/lib/site-types";

/** "MTG Star Trek" and "Play Booster Display": what players call the set, then the product without it. A name that already says its set
 *  ("Armory Deck: Boltyn") stands alone, so no set is said twice. */
function named(p: Product): Pick<WantedBox, "phrase" | "label"> {
  const short = shortName(p.name);
  const s = setById(p.setId);
  if (!s) return { phrase: "", label: short };
  const set = seoSet(s).name;
  const label = withoutSet(short, set);
  const said = label === short && set.toLowerCase().split(/\W+/).every((w) => short.toLowerCase().includes(w));
  return said ? { phrase: setPhrase({ ...s, name: short, code: "" }), label: "" } : { phrase: setPhrase(s), label };
}
const checkedDay = () => dayOf(meta()?.updatedAt);

/** The home page and /sealed. Eight games in the order the hero links them, so a market where the first ones are sold out still has three. */
export function homeLine(): MarketLines {
  const boxes = products().filter((p) => p.kind === "sealed" && p.sealedType === "Booster Box" && worthFeaturing(p.id) && !setById(p.setId)?.upcoming);
  const games = gameViews();
  const groups = games.length > 1 ? heroGames(games, HOME_DEMAND, 8).map((g) => boxes.filter((p) => lineOfSet(setById(p.setId))?.slug === g.line.slug)) : [boxes];
  const wanted = groups.map((g) => rankProducts(g).slice(0, 12).map((p): WantedBox => ({ ...named(p), offers: priceOf(p.id).offers })));
  const day = checkedDay();
  return byMarket((m) => wantedAnswer(wanted, m, day, storeName));
}

/** The middle of a few stores moves with one wrong listing; of five or more it does not. */
const SURE_STORES = 5;

/** A sale page, whose countries stand in the order its day matters in. A product is named once, so three countries say three things. */
export function saleLine(markets: readonly Market[]): Part[] {
  const said = new Set<number>();
  const deals = markets.flatMap((market): SaleDeal[] => {
    if (said.size >= 3) return [];
    const wanted = rankBy(storeDealsIn(market, 400, "sealed"), (d) => d.p).filter((d) => !d.offer.stale && !said.has(d.p.id));
    const d = wanted.find((x) => x.stores >= SURE_STORES) ?? wanted[0];
    if (!d) return [];
    said.add(d.p.id);
    const { phrase, label } = named(d.p);
    return [{ market, name: `${phrase} ${label}`.trim(), cents: d.offer.cents, pct: d.saving }];
  });
  return saleAnswer(deals, checkedDay());
}
