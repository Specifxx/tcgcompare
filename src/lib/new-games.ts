// New games on TCGplayer (owner, 2026-12-08: "build all of these"; the earnings review's upgrade 7). The two sites
// that earn most per visitor were each the first price site for a new game, so the day TCGplayer opens a product
// line for a game we do not list, somebody should know. `scripts/new-games.ts` (new-games.yml, weekly) reads
// TCGCSV's category list, and this file decides what is new. Pure: no network, no clock of its own.
//
// It only reports. A game goes on the site as a line in SITE.lines, by a person or a session, after the rule in
// CLAUDE.md ("a market of roughly US$1M a year or more"); nothing here adds a page.

export interface TcgCategory {
  categoryId: number;
  name: string;
  displayName?: string | null;
}

export interface Candidate {
  categoryId: number;
  name: string;
  /** The day this run first saw the category (YYYY-MM-DD). */
  firstSeen: string;
  /** Sets TCGplayer lists for it, when the run could read them. */
  groups: number | null;
}

export interface NewGamesState {
  checkedAt: string;
  /** Every category id seen so far, with its name. The first run fills this and reports nothing. */
  seen: Record<string, string>;
  /** Categories that appeared after the first run and are neither listed (SITE.lines) nor ignored. */
  candidates: Candidate[];
}

/**
 * What a run makes of TCGplayer's category list.
 * - No earlier state: everything is the baseline, nothing is new (TCGplayer has ~90 lines, most not card games).
 * - Later: a category id the state has never seen is a candidate, unless it is already a line or is ignored.
 * - A candidate leaves the list once its id is a line or is ignored; otherwise it stays until someone decides.
 */
export function judgeCategories(
  categories: TcgCategory[],
  prev: NewGamesState | null,
  o: { tracked: number[]; ignored: number[]; today: string; groupsOf?: (id: number) => number | null },
): { state: NewGamesState; fresh: Candidate[] } {
  const settled = new Set([...o.tracked, ...o.ignored]);
  const seen: Record<string, string> = { ...(prev?.seen ?? {}) };
  const fresh: Candidate[] = [];
  for (const c of categories) {
    const key = String(c.categoryId);
    const name = (c.displayName || c.name || "").trim() || `Category ${c.categoryId}`;
    if (prev && !(key in seen) && !settled.has(c.categoryId)) {
      fresh.push({ categoryId: c.categoryId, name, firstSeen: o.today, groups: o.groupsOf?.(c.categoryId) ?? null });
    }
    seen[key] = name;
  }
  const kept = (prev?.candidates ?? []).filter((c) => !settled.has(c.categoryId) && !fresh.some((f) => f.categoryId === c.categoryId));
  const candidates = [...kept, ...fresh].sort((a, b) => a.firstSeen.localeCompare(b.firstSeen) || a.categoryId - b.categoryId);
  return { state: { checkedAt: o.today, seen, candidates }, fresh };
}

/** The ops monitor's verdict (scripts/ops-monitor.ts, "New games on TCGplayer"): amber while a game waits for a decision, red when the weekly read has stopped. */
export function newGamesVerdict(state: NewGamesState | null, now: Date): { status: "ok" | "warn" | "fail"; detail: string } {
  if (!state) return { status: "warn", detail: "data/state/tcg-categories.json missing: the New games workflow has not run yet" };
  const days = (now.getTime() - new Date(`${state.checkedAt}T00:00:00Z`).getTime()) / 86_400_000;
  if (days > 21) return { status: "fail", detail: `TCGplayer's category list was last read ${Math.floor(days)} days ago: check the New games workflow` };
  if (state.candidates.length) {
    const list = state.candidates.map((c) => `${c.name} (category ${c.categoryId}, since ${c.firstSeen}${c.groups != null ? `, ${c.groups} sets` : ""})`).join("; ");
    return { status: "warn", detail: `New on TCGplayer and not listed here: ${list}. Add it to SITE.lines if it has a market, or to NEW_GAMES_IGNORED with a reason.` };
  }
  return { status: days > 9 ? "warn" : "ok", detail: `${Object.keys(state.seen).length} TCGplayer categories known, none new; read ${Math.floor(days)} days ago` };
}
