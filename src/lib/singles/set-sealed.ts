// The cheapest way into a singles set (owner's yes 2026-12-14, untapped-demand research item 8 merged with the competitor
// teardown's "chase-cards page per set"): a singles set page opens with the set's booster box, Elite Trainer Box and bundle at
// their cheapest in-stock price, then its chase cards. The sealed rows link to our own sealed page (/card/<slug>) and carry its buy button.
// The singles set's TCGplayer group id is TCG Prices' set id, so the products are found by id, never by title. Pure (no fs).

import type { Offer, Product } from "@/lib/site-types";

/** The sealed kinds a card hunter compares against singles, in the order shown. Other sealed (tins, collections) stays on the set's sealed page. */
export const SET_SEALED_TYPES = ["Booster Box", "Elite Trainer Box", "Bundle"] as const;
export const SET_SEALED_MAX = 3;

const rank = (t: string | null) => SET_SEALED_TYPES.indexOf((t ?? "") as (typeof SET_SEALED_TYPES)[number]);
/** In stock somewhere we can send a buyer: a store row or TCGplayer, never a stale or pre-order row. */
export const buyable = (best: readonly Offer[]) => best.some((o) => o.inStock && !o.stale && !o.preorder);

export interface SealedStock {
  best: readonly Offer[];
  /** Sources with it in stock (summaryOf(id).inStockSources). */
  sellers: number;
}

/**
 * Up to SET_SEALED_MAX of the set's boxes, ETBs and bundles that are in stock: the most widely stocked of each kind first
 * (box, then ETB, then bundle), then the next most widely stocked to fill the row. A one-seller oddity (a club-store
 * two-pack) never pushes out the product every store sells.
 */
export function setSealedPicks(products: readonly Product[], stockOf: (id: number) => SealedStock): Product[] {
  const ok = products
    .map((p, i) => ({ p, i, r: p.kind === "sealed" ? rank(p.sealedType) : -1, st: stockOf(p.id) }))
    .filter((x) => x.r >= 0 && buyable(x.st.best))
    .sort((a, b) => a.r - b.r || b.st.sellers - a.st.sellers || a.i - b.i);
  const firsts = ok.filter((x, k) => k === 0 || ok[k - 1].r !== x.r);
  const rest = ok.filter((x) => !firsts.includes(x)).sort((a, b) => b.st.sellers - a.st.sellers || a.r - b.r || a.i - b.i);
  return [...firsts, ...rest].slice(0, SET_SEALED_MAX).map((x) => x.p);
}

/** The chase cards: the set's most valuable cards, dearest first. */
export function chaseOf<T>(cards: readonly T[], value: (c: T) => number | null, n = 8): T[] {
  return cards.filter((c) => (value(c) ?? 0) > 0).sort((a, b) => (value(b) ?? 0) - (value(a) ?? 0)).slice(0, n);
}
