// THE GOOGLE CORE (2026-12-27, DECISIONS.md "Google sees a small site"). Google took this whole site out of its results on 26 November
// and has not put it back: it judges the site, not the page. So it is asked to look at about 230 pages that differ from each other, not
// 1,692 that mostly don't (a set here has one booster box, so its set page, its type page and its product page said the same thing).
// Every other page stays live, linked and open to every other engine and assistant (robots-meta.ts "not-google", never "nobody"), and
// IndexNow still tells Bing about all of them. The same rule as DexCompare's. PURE. To undo everything at once: GOOGLE_CORE_ONLY = false.
export const GOOGLE_CORE_ONLY: boolean = true;

/** The one kind of product people compare across shops in every game here. */
export const CORE_SEALED_TYPE = "Booster Box";
/** The lists people search for by name (owner, 2027-01-01: "booster packs, booster boxes, booster cases, the whole suite"): a game's own list of
 *  each, where the game has no site of its own. Packs and cases are shown to Google as lists: a pack's own page repeats its box's. */
export const CORE_TYPE_HUBS: ReadonlySet<string> = new Set(["booster-box", "booster-pack", "case"]);
/** Products a pack or case list needs to be worth reading beside the box list. */
export const CORE_LIST_MIN = 8;
/** A case is a page of its own (US$600 and up, compared shop by shop), and fewer shops sell one. */
export const CORE_CASE_STORES = 3;
/** In-stock stores a product needs: a real comparison, not two rows. */
export const CORE_MIN_STORES = 8;
/** A set counts as current this long after its release. */
export const CORE_SET_MONTHS = 24;

export function currentSet(releasedOn: string | null | undefined, today: string): boolean {
  if (!releasedOn) return false;
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - CORE_SET_MONTHS);
  return releasedOn >= d.toISOString().slice(0, 10);
}

/** A product page in the core: a current set's booster box or case that enough stores have, or one Search Console already shows people. */
export function productInCore(sealedType: string | null, s: { storeOffers: number; searchShown?: boolean }, releasedOn: string | null | undefined, today = new Date().toISOString().slice(0, 10)): boolean {
  if (!GOOGLE_CORE_ONLY || s.searchShown) return true;
  const need = sealedType === CORE_SEALED_TYPE ? CORE_MIN_STORES : sealedType === "Case" ? CORE_CASE_STORES : Infinity;
  return s.storeOffers >= need && currentSet(releasedOn, today);
}
