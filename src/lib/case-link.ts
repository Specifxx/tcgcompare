// "Buying several? Compare the sealed case" (2026-12-17, eBay/TCGplayer earnings review): the biggest eBay and TCGplayer
// commissions are cases (a Cyberpunk 6-box case paid A$60.60 against about A$3 for a box), so a box, ETB or bundle page
// links its own case. The pair is told by name only inside one set: TCGplayer names a case exactly as its unit plus
// " Case" ("Prismatic Evolutions Elite Trainer Box" -> "Prismatic Evolutions Elite Trainer Box Case"). Anything else
// (a Commander Deck Case, a Scene Box Case, a "Master Case", a case with an edition tag after "Case") pairs with nothing:
// a wrong case link is worse than none. No unit count is claimed.
import type { Product } from "@/lib/site-types";

type Item = Pick<Product, "id" | "name" | "slug" | "kind" | "sealedType" | "setId">;

const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

/** The one case of `unit` among `inSet` (the same set's products) that `buyable` accepts, or null when none or two fit. */
export function caseFor<T extends Item>(unit: T, inSet: readonly T[], buyable: (id: number) => boolean): T | null {
  if (unit.kind !== "sealed" || !unit.sealedType || unit.sealedType === "Case" || /\bcase\b/i.test(unit.name)) return null;
  const want = `${norm(unit.name)} case`;
  const hits = inSet.filter((p) => p.id !== unit.id && p.setId === unit.setId && p.kind === "sealed" && p.sealedType === "Case" && norm(p.name) === want);
  return hits.length === 1 && buyable(hits[0].id) ? hits[0] : null;
}
