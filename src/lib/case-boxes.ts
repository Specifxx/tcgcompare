// How many booster boxes a sealed case holds, and what that makes one box cost (2026-12-29, DECISIONS.md: one shopper's Gundam cases
// earned more than the rest of the week). A count comes from the case's own title, else from the game (GameLine.boxesPerCase: only a
// game whose every booster box case holds the same number, with its source). Never guessed; a Deck Build Box case is not a booster box case.
import { caseCount } from "@/lib/sealed-rank";
import type { GameLine } from "@/lib/site-types";

export function boxesInCase(p: { name: string; sealedType: string | null }, line: Pick<GameLine, "boxesPerCase"> | null | undefined): number | null {
  if (p.sealedType !== "Case") return null;
  return caseCount(p.name) ?? (/\bbooster (?:box|display) case\s*$/i.test(p.name) ? line?.boxesPerCase ?? null : null);
}

/** A case's price per box, rounded UP to the cent: never shown as less than it is. */
export const perBoxCents = (caseCents: number, boxes: number): number => Math.ceil(caseCents / boxes);
