// THE GOOGLE CORE (2026-12-27, DECISIONS.md "Google sees a small site"). Google took this whole site out of its results on 26 November
// and has not put it back: it judges the site, not the page. So it is asked to look at about 230 pages that differ from each other, not
// 1,692 that mostly don't (a set here has one booster box, so its set page, its type page and its product page said the same thing).
// Every other page stays live, linked and open to every other engine and assistant (robots-meta.ts "not-google", never "nobody"), and
// IndexNow still tells Bing about all of them. The same rule as DexCompare's. PURE. To undo everything at once: GOOGLE_CORE_ONLY = false.
export const GOOGLE_CORE_ONLY: boolean = true;

/** The one kind of product people compare across shops in every game here. */
export const CORE_SEALED_TYPE = "Booster Box";
export const CORE_TYPE_HUB = "booster-box";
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

/** A product page in the core: a current set's booster box that enough stores have, or one Search Console already shows people. */
export function productInCore(sealedType: string | null, s: { storeOffers: number; searchShown?: boolean }, releasedOn: string | null | undefined, today = new Date().toISOString().slice(0, 10)): boolean {
  if (!GOOGLE_CORE_ONLY || s.searchShown) return true;
  return sealedType === CORE_SEALED_TYPE && s.storeOffers >= CORE_MIN_STORES && currentSet(releasedOn, today);
}
