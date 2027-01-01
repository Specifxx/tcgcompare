// Buy clicks per game on our own single-game sites, for the order of this site's ads (src/lib/ad-games.ts). Each site commits its own
// demand.json every day (page views and buy clicks per product, from RiftCompare's /api/demand); this adds up the clicks from their PUBLIC main
// branches, and which of our sets they were for. No analytics query of our own. Run by refresh-prices.yml before its data commit; never fatal: a site that cannot be read keeps its
// last numbers, and with none read the file is left alone (the ads fall back to SITE.adGames once it is ten days old).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { setOfClick, type AdDemand, type Pace } from "../src/lib/ad-games";
import { products, sets } from "../src/lib/data";
import type { DemandFile } from "../src/lib/home-rank";

const SITES: Record<string, string> = {
  pkm: "CompareEmpire/main/apps/dexcompare-sealed/data/demand.json",
  mtg: "mtgcompare/main/data/demand.json",
  op: "OpCompare/main/data/demand.json",
  rb: "TCGEmpire/main/data/demand.json",
  gun: "GundamCompare/main/data/demand.json",
  lor: "lorcanacompare/main/data/demand.json",
  ygo: "ygocompare/main/data/demand.json",
  cp: "cyberpunkcompare/main/data/demand.json",
};
/** The sites whose product keys carry a set's code ("ogn-booster-box"). */
const CODED = new Set(["rb", "op", "gun"]);
const OUT = "data/ad-demand.json";

async function main() {
  const last: AdDemand = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  const games: Record<string, Pace> = { ...last.games };
  const bySet: NonNullable<AdDemand["sets"]> = { ...last.sets };
  const lineOf = new Map(sets().map((s) => [s.id, s.line]));
  let read = 0;
  await Promise.all(
    Object.entries(SITES).map(async ([game, file]) => {
      try {
        const r = await fetch(`https://raw.githubusercontent.com/Specifxx/${file}`, { signal: AbortSignal.timeout(30_000) });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = (await r.json()) as DemandFile;
        if (!d.clicks || !["ok", "partial"].includes(d.status ?? "")) throw new Error(`no clicks (${d.status})`);
        games[game] = Object.values(d.clicks).reduce<Pace>((n, c) => [n[0] + (c[0] || 0), n[1] + (c[1] || 0)], [0, 0]);
        const mine = { products: new Map(products().filter((p) => lineOf.get(p.setId) === game).map((p) => [p.slug, p.setId])), sets: sets().filter((s) => s.line === game), codes: CODED.has(game) };
        const into: Record<string, Pace> = {};
        for (const [key, c] of Object.entries(d.clicks)) {
          const id = setOfClick(key, mine);
          if (id != null) into[id] = [(into[id]?.[0] ?? 0) + (c[0] || 0), (into[id]?.[1] ?? 0) + (c[1] || 0)];
        }
        bySet[game] = Object.fromEntries(Object.entries(into).filter(([, p]) => p[0] >= 5));
        read++;
      } catch (e) {
        console.log(`::warning::ad demand: ${game} not read (${e instanceof Error ? e.message : e}); keeping its last numbers.`);
      }
    }),
  );
  // Half the sites gone is not today's demand: leave the date old, so a lasting fault falls back instead of freezing the order.
  if (read < Object.keys(SITES).length / 2) return;
  const inOrder = <T,>(o: Record<string, T>) => Object.fromEntries(Object.keys(SITES).filter((g) => o[g]).map((g) => [g, o[g]]));
  const sorted = inOrder(games);
  writeFileSync(OUT, JSON.stringify({ asOf: new Date().toISOString(), games: sorted, sets: inOrder(bySet) }) + "\n");
  console.log(`ad demand: ${Object.entries(sorted).map(([g, p]) => `${g} ${p.join("/")}`).join(", ")}`);
}
main();
