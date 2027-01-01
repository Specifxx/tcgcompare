// The big ticket cases as buy rows (components/SealedQuickBuy.tsx) and the eBay button every US$600+ buy row carries. Server only.
import type { QuickBuyItem } from "@/components/SealedQuickBuy";
import { adKind } from "./ad-lineup";
import { isBig } from "./big-ticket";
import { bigTicketCases, heldEbayOf } from "./card-ads";
import { boxesInCase } from "./case-boxes";
import { refCents, releaseSetOf, setById, summaryOf } from "./data";
import { imageAt } from "./image";
import { ebayQueryOf, lineById, lineOfSet } from "./lines";
import { shortName } from "./names";
import { isPreorder } from "./preorders";
import { ebayQueryFor, orderable, productOffers } from "./product-page";
import type { Product } from "./site-types";

/** eBay's button for a product of US$600 or more; null for everything cheaper. */
export function ebayButton(p: Product): QuickBuyItem["ebay"] {
  const us = refCents(p.id) ?? summaryOf(p.id).best.find((o) => o.market === "US" && orderable(o))?.cents;
  return isBig(us) ? { query: ebayQueryFor(p.name, ebayQueryOf(setById(p.setId))), held: heldEbayOf(p.id) } : null;
}

export const caseBoxes = (p: Product): number | null => boxesInCase(p, lineById(lineOfSet(setById(p.setId))?.id));

export function bigCaseItems(limit: number): QuickBuyItem[] {
  return bigTicketCases(limit).map((p) => {
    const s = summaryOf(p.id);
    const set = releaseSetOf(p);
    return { id: p.id, slug: p.slug, name: shortName(p.name), image: imageAt(p.image, "200w"), best: productOffers(s.best, !!set && isPreorder(set)), stores: s.listedSources, boxes: caseBoxes(p), ebay: ebayButton(p) };
  });
}

/** A set's products with its big cases someone can order today first, two at most (booster box and trainer box cases before others), so its boxes stay in the block. */
export function casesFirst(sealed: readonly Product[]): Product[] {
  const cases = sealed
    .filter((p) => adKind(p.name)?.tier === "case" && ebayButton(p) && summaryOf(p.id).best.some(orderable))
    .sort((a, b) => Number(adKind(b.name)!.main) - Number(adKind(a.name)!.main))
    .slice(0, 2);
  const rest = sealed.filter((p) => !cases.includes(p));
  const isCase = (p: Product) => p.sealedType === "Case";
  // The set's other cases after everything else: a set with seven of them (30th Celebration) filled all six places.
  return [...cases, ...rest.filter((p) => !isCase(p)), ...rest.filter(isCase)];
}
