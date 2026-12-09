// TCG Prices' eBay budget (owner, 2026-12-09: "give tcgprices the spare quota from figurecompare"; DECISIONS.md 2026-12-09).
//
// The keyset is the owner's second eBay account ("API4", 5,000 Browse calls a Pacific day), which FigureCompare used until it
// was paused on 2026-12-09. WargameCompare still uses it ONCE A WEEK (its import is scheduled Mondays 19:20 UTC, a Pacific Monday,
// and GitHub starts it hours late), spending up to 2,500 down to eBay's live remaining minus 300. So this site:
//   - keeps its own count per PACIFIC day (eBay's quota day) in data/state/ebay-usage.json, capped by TCGPRICES_EBAY_DAILY_CAP
//     (a repository variable the owner's script sets with the keys; 0 or unset = off; never above MAX_DAILY_CAP);
//   - never takes eBay's live remaining below RESERVE, and on a Pacific Monday or Tuesday, until WargameCompare's weekly run has
//     spent (its data/ebay.json shows a day in this Pacific week), leaves WARGAME_HOLD more for it;
//   - spends at most RUN_SHARE of its day in one run, since the import runs four times a day.
// Pure functions, pinned by tests/ebay-budget.test.ts.

export const MAX_DAILY_CAP = 4600; // 5,000 less a 400 margin: Figure's 2,500 and the Wargame headroom it left
export const RESERVE = 300;
export const WARGAME_HOLD = 2800; // Wargame spends up to 2,500 down to remaining - 300
export const RUN_SHARE = 0.35;

/** eBay's quota day: the date in America/Los_Angeles. */
export function pacificDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** 0 = Sunday … 6 = Saturday, in Pacific time. */
export function pacificWeekday(now: Date): number {
  const d = pacificDay(now);
  return new Date(`${d}T12:00:00Z`).getUTCDay();
}

/** The Pacific Monday of now's week (YYYY-MM-DD). */
export function pacificMonday(now: Date): string {
  const d = new Date(`${pacificDay(now)}T12:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

export function dailyCapFromEnv(v: string | undefined): number {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAX_DAILY_CAP) : 0;
}

/** Whether WargameCompare's weekly run is still due on the keyset: a Pacific Monday or Tuesday with no Wargame day this week. */
export function wargameDue(now: Date, wargameDays: readonly string[] | null): boolean {
  const wd = pacificWeekday(now);
  if (wd !== 1 && wd !== 2) return false;
  if (wargameDays == null) return true; // unreadable: assume it has not run
  const monday = pacificMonday(now);
  return !wargameDays.some((d) => d >= monday);
}

export interface BudgetInput {
  dailyCap: number;
  usedToday: number;
  /** eBay's live remaining count for the keyset, or null when unknown */
  remaining: number | null;
  wargameDue: boolean;
}

/** This run's calls. */
export function runBudget(i: BudgetInput): number {
  if (i.dailyCap <= 0) return 0;
  const hold = RESERVE + (i.wargameDue ? WARGAME_HOLD : 0);
  // Unknown remaining: our own count only, and on a hold day never more than the keyset less Wargame's share.
  const ownCap = i.wargameDue ? Math.min(i.dailyCap, 5000 - hold) : i.dailyCap;
  const ownLeft = ownCap - i.usedToday;
  const live = i.remaining == null ? Infinity : i.remaining - hold;
  const perRun = Math.ceil(i.dailyCap * RUN_SHARE);
  return Math.max(0, Math.floor(Math.min(ownLeft, live, perRun)));
}
