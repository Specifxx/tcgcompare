// PRODUCTS WITH THEIR OWN RELEASE DAY (2026-12-29; DECISIONS.md). The same idea as DexCompare's lib/product-releases.ts.
//
// Pre-order is read from a product's SET, and TCGplayer files boxes that belong to no set (a holiday box, a premium collection) under
// one catch-all set dated 2018: weeks before anyone had them they read "in stock". A product listed here goes by its own day.
//
// Facts only: a date goes in when a distributor or the trade press prints it, with the source beside it, never from a shop's title.
// Keyed by TCGplayer id. An entry can stay after its day: it then dates the product's release correctly.
import type { Product, SetInfo } from "./site-types";
import { todayIso } from "./preorders";

const ICV2 = "https://icv2.com/articles/news/view/64116/pokemon-tcg-2027-product-release-calendar";

export const PRODUCT_RELEASES: Record<number, { name: string; releasedOn: string; source: string }> = {
  735297: { name: "Valentine’s Day Box", releasedOn: "2027-01-15", source: ICV2 },
  736404: { name: "Pokemon Day 2027 Collection", releasedOn: "2027-01-29", source: ICV2 },
  739092: { name: "Mega Rayquaza ex Premium Tournament Collection", releasedOn: "2027-02-12", source: ICV2 },
};

/** The product's own English release day, or null when it simply comes out with its set. */
export const ownRelease = (id: number): string | null => PRODUCT_RELEASES[id]?.releasedOn ?? null;

/** Not out yet by its own day. */
export const ownPreorder = (id: number, today = todayIso()): boolean => (ownRelease(id) ?? "") > today;

/** The set as this product's release sees it: the same set, with the product's own day over the set's when it has one. */
export function withOwnRelease<S extends SetInfo | null>(p: Pick<Product, "id">, set: S, today = todayIso()): S {
  const day = ownRelease(p.id);
  return set && day ? { ...set, releasedOn: day, upcoming: day > today } : set;
}
