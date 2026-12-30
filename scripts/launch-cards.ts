// Reads every card TCGplayer lists of the sets about to come out (lib/launches.ts) from TCGCSV's public daily copy into
// data/launch/<slug>.json. Daily, in the site's own data workflow; a failed or shrunken read keeps yesterday's file. `--from <file>` builds
// from a saved { "<category>/<group>": { products } } instead of the network.
import fs from "node:fs";
import path from "node:path";
import { launchRows, type LaunchRow, type TcgProduct } from "../src/lib/launch-cards";
import { LAUNCHES } from "../src/lib/launches";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const at = process.argv.indexOf("--from");
  const saved = at > 0 ? (JSON.parse(fs.readFileSync(process.argv[at + 1], "utf8")) as Record<string, { products: TcgProduct[] }>) : null;
  const today = new Date().toISOString().slice(0, 10);
  let failed = 0;
  for (const l of LAUNCHES) {
    if (today > l.until) continue;
    const file = path.join("data", "launch", `${l.slug}.json`);
    const before: LaunchRow[] = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).cards : [];
    try {
      const products: TcgProduct[] = [];
      for (const g of l.groups) {
        const key = `${g.category}/${g.group}`;
        if (saved) products.push(...(saved[key]?.products ?? []));
        else {
          const res = await fetch(`https://tcgcsv.com/tcgplayer/${key}/products`, { headers: { "User-Agent": "launch-card-gallery/1.0" }, signal: AbortSignal.timeout(30_000) });
          if (!res.ok) throw new Error(`TCGCSV ${key}: ${res.status}`);
          products.push(...((await res.json()) as { results: TcgProduct[] }).results);
          await wait(300);
        }
      }
      const rows = launchRows(l, products, before, today);
      if (rows.length < before.length * 0.5) throw new Error(`${rows.length} cards, ${before.length} yesterday: kept yesterday's`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, `${JSON.stringify({ readAt: new Date().toISOString(), cards: rows })}\n`);
      console.log(`${l.slug}: ${rows.length} cards, ${rows.filter((r) => r.pic).length} with a picture (${before.length} before)`);
    } catch (e) {
      failed++;
      console.error(`${l.slug}: ${e instanceof Error ? e.message : e}`);
    }
  }
  if (failed) process.exitCode = 1;
}

void main();
