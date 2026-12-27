// The nav link for the Black Friday / Cyber Monday page while its strip shows (lib/black-friday.ts saleStrip).
// Server-side only: it reads the data files' date.
import { OFFER_BAR_PHASES, offerPhase } from "@/lib/offer-calendar";
import { meta } from "@/lib/data";
import { saleStrip } from "@/lib/black-friday";
import type { NavLink } from "@/lib/nav";

export function holidayNav(): NavLink | null {
  const s = saleStrip((meta()?.updatedAt ?? new Date().toISOString()).slice(0, 10));
  return s ? { href: s.href, label: s.name } : null;
}

/**
 * The dated offer bar (Boxing Day sales to the January sales, lib/offer-calendar.ts) rides inside the holiday strip, so the
 * layout draws the strip while that bar is due somewhere (owner, 2026-12-25: "get all the sites released for boxing day").
 * Without this the strip only ever drew in the Black Friday window and the Boxing Day bar never showed here.
 */
export function offerBarSeason(now: number = Date.now()): boolean {
  return [840, 0, -600].some((o) => OFFER_BAR_PHASES.includes(offerPhase(now, o)));
}
