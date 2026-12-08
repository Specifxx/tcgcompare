// Weekly (new-games.yml): has TCGplayer opened a product line for a game this site does not list? Reads TCGCSV's
// category list (one request, plus one per new category for its set count), compares it with
// data/state/tcg-categories.json and writes that file back. It reports only: the ops monitor shows a waiting game
// as a heads-up, which reaches the Monday report. Runs in GitHub Actions only (the cloud container cannot reach
// tcgcsv.com). Never fatal for anything else: no import reads its file.
import fs from "node:fs";
import path from "node:path";
import { SITE } from "@/site.config";
import { NEW_GAMES_IGNORED } from "@/content/new-games-ignored";
import { fetchJson, sleep } from "@/lib/import/http";
import { TCGCSV_INIT } from "@/lib/import/tcgcsv";
import { judgeCategories, type NewGamesState, type TcgCategory } from "@/lib/new-games";

const FILE = path.join(process.cwd(), "data/state/tcg-categories.json");
const BASE = "https://tcgcsv.com/tcgplayer";

async function main() {
  const prev = fs.existsSync(FILE) ? (JSON.parse(fs.readFileSync(FILE, "utf8")) as NewGamesState) : null;
  const categories = (await fetchJson<{ results: TcgCategory[] }>(`${BASE}/categories`, TCGCSV_INIT)).results;
  if (!Array.isArray(categories) || categories.length < 20) throw new Error(`TCGCSV listed ${categories?.length ?? 0} categories: not believed, nothing written`);
  const tracked = (SITE.lines ?? []).map((l) => l.tcgcsvCategoryId);
  const ignored = NEW_GAMES_IGNORED.map((x) => x.categoryId);
  const today = new Date().toISOString().slice(0, 10);

  // The set count of each category the state has not seen, so the report says how real the game is.
  const groups = new Map<number, number | null>();
  if (prev) {
    for (const c of categories) {
      if (String(c.categoryId) in prev.seen || tracked.includes(c.categoryId) || ignored.includes(c.categoryId)) continue;
      try {
        groups.set(c.categoryId, (await fetchJson<{ results: unknown[] }>(`${BASE}/${c.categoryId}/groups`, TCGCSV_INIT)).results.length);
      } catch {
        groups.set(c.categoryId, null);
      }
      await sleep(300);
    }
  }

  const { state, fresh } = judgeCategories(categories, prev, { tracked, ignored, today, groupsOf: (id) => groups.get(id) ?? null });
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, `${JSON.stringify(state, null, 1)}\n`);
  console.log(`[new-games] ${categories.length} categories, ${tracked.length} listed here, ${prev ? `${fresh.length} new` : "first run: baseline written"}, ${state.candidates.length} waiting`);
  for (const c of fresh) console.log(`[new-games] NEW: ${c.name} (category ${c.categoryId}${c.groups != null ? `, ${c.groups} sets` : ""})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
