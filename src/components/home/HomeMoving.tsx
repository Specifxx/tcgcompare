import { bigTicketCases } from "@/lib/card-ads";
import { caseBoxes } from "@/lib/big-ticket-items";
import { deals, productById, summaryOf, setById, storeDealsIn, worthFeaturing, releaseSetOf } from "@/lib/data";
import { readGold } from "@/lib/gold-file";
import { rankBy, rankProducts } from "@/lib/home-demand";
import { movingBoards, MOVING_ROWS, type MovingBoard, type MovingItem } from "@/lib/home-moving";
import { imageAt } from "@/lib/image";
import { shortName } from "@/lib/names";
import { readRestocks } from "@/lib/restocks";
import { heroItem } from "@/lib/sealed-hero";
import { MARKETS, type Market, type Product } from "@/lib/site-types";
import { SITE } from "@/site.config";
import { MovingBoards } from "./MovingBoards";

const item = (p: Product, cents: number, currency: string): MovingItem => ({ slug: p.slug, name: shortName(p.name), set: setById(p.setId)?.name ?? null, image: imageAt(p.image, "200w"), cents, currency });

/** Today's savings in a market, one a product, the ones people buy first: the US against TCGplayer's market price, elsewhere against the
 *  middle store of that market. */
function savings(m: Market) {
  const seen = new Set<number>();
  const list = (m === "US" ? deals(24) : storeDealsIn(m, 24)).filter((d) => !seen.has(d.p.id) && seen.add(d.p.id));
  return rankBy(list, (d) => d.p)
    .slice(0, MOVING_ROWS)
    .map((d) => ({ ...item(d.p, d.offer.cents, d.offer.currency), pct: d.saving }));
}

/** The big ticket cases, each at this market's own cheapest store, or at TCGplayer in US$ where no local shop has it or it asks less in the same currency. */
function cases(m: Market) {
  return bigTicketCases(12)
    .flatMap((p) => {
      const local = heroItem(p).prices[m];
      const tcg = summaryOf(p.id).best.find((o) => o.source === "tcgplayer" && o.inStock);
      const o = local && !(tcg && tcg.currency === local.currency && tcg.cents < local.cents) ? local : tcg;
      return o ? [{ ...item(p, o.cents, o.currency), boxes: caseBoxes(p), abroad: o === tcg && m !== "US" }] : [];
    })
    .slice(0, MOVING_ROWS);
}

/** What a store in this market had sold out and sells again this week, most opened first, at today's cheapest store. */
function restocked(m: Market): MovingItem[] {
  const here = new Set<string>(SITE.stores.filter((s) => s.market === m).map((s) => s.key));
  const back = new Map<number, Product>();
  for (const e of readRestocks()?.events ?? []) {
    const p = here.has(e.s) ? productById(e.p) : undefined;
    if (p && p.kind === "sealed" && p.image && p.sealedType !== "Insert" && worthFeaturing(p.id) && !releaseSetOf(p)?.upcoming) back.set(p.id, p);
  }
  const out: MovingItem[] = [];
  for (const p of rankProducts([...back.values()])) {
    const now = heroItem(p).prices[m];
    if (now && !now.preorder) out.push(item(p, now.cents, now.currency));
    if (out.length >= MOVING_ROWS) break;
  }
  return out;
}

/**
 * The home page's one section of moving prices (owner, 2026-12-28: "have all of that inside the see what's moving before you buy … and get
 * rid of the need to have multiple of the same thing"). It took the place of the boxes-and-cases row, today's top deals and the look inside
 * Premium. The page is one cached copy, so it carries every market's boards and the browser shows the visitor's own.
 */
export function HomeMoving() {
  const byMarket: Partial<Record<Market, MovingBoard[]>> = {};
  for (const m of MARKETS) byMarket[m] = movingBoards({ cases: cases(m), gold: readGold(m), savings: savings(m), vs: m === "US" ? "market" : "stores", backs: restocked(m) });
  return <MovingBoards byMarket={byMarket} />;
}
