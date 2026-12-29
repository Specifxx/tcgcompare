import { goHref } from "./affiliate";
import { CHEAPER, cheaperOf, type CheaperFind, type CheaperRow } from "./cheaper-find";
import { meta, priceOf, products, summaryOf, releaseSetOf } from "./data";
import { imageAt } from "./image";
import { shortName } from "./names";
import { isPreorder } from "./preorders";
import { sourceNameServer } from "./sources";
import { CURRENCY, type Market } from "./site-types";

// A market's "we found this cheaper" list (rules: lib/cheaper-find.ts), from the import's own committed rows: no eBay call. Server only.
// eBay rows are the visitor's own eBay and TCGplayer is the US only, so a market without either has an empty list.

/** The market's finds, the products most shops stock first. */
export function cheaperList(market: Market): CheaperFind[] {
  const read = meta()?.updatedAt ?? "";
  const finds: { find: CheaperFind; shops: number }[] = [];
  for (const p of products()) {
    if (p.kind !== "sealed" || !p.image) continue;
    const s = summaryOf(p.id);
    // Without a marketplace row here there is nothing to find: its set's price file is never opened.
    if (!s.ebay.some((o) => o.market === market) && !(market === "US" && s.best.some((o) => o.source === "tcgplayer"))) continue;
    const set = releaseSetOf(p);
    if (!set || isPreorder(set)) continue;
    const rows = priceOf(p.id)
      .offers.filter((o) => o.market === market && o.currency === CURRENCY[market] && o.inStock && !o.preorder && !o.stale && o.source !== "amazon")
      .map((o): CheaperRow => ({
        kind: o.source === "ebay" ? "ebay" : o.source === "tcgplayer" ? "tcgplayer" : "shop",
        name: sourceNameServer(o),
        cents: o.cents,
        // A shop's own measured postage is not counted: the line compares with the price on its page.
        postageCents: o.source === "ebay" ? (o.shippingCents ?? null) : null,
        url: o.url,
        checkedAt: o.checkedAt ?? read,
      }));
    const find = cheaperOf(rows, { slug: p.slug, name: shortName(p.name), imageUrl: imageAt(p.image, "200w") ?? null, currency: CURRENCY[market] });
    if (find) finds.push({ find: { ...find, href: goHref({ url: find.href, source: find.venue, market }, p.id, find.venue === "ebay" ? "suggest-ebay" : "suggest-tcg") }, shops: rows.filter((r) => r.kind === "shop").length });
  }
  return finds.sort((a, b) => b.shops - a.shops).slice(0, CHEAPER.LIST).map((f) => f.find);
}
