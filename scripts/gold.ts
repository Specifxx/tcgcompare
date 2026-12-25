// Writes the Gold and Diamond tools' files after a price update (lib/gold-file.ts): today's store rows are folded into
// data/state/store-history.json, then data/public/gold-<MARKET>.json is written again. No network. Run by the daily price job.
import fs from "node:fs";
import path from "node:path";
import { buildGold, foldDay, HISTORY_FILE, PUBLIC_DIR, readStoreHistory, type GoldProduct } from "@/lib/gold-file";
import { priceOf, products, setById } from "@/lib/data";
import { MARKETS } from "@/lib/site-types";
import { sourceNameServer } from "@/lib/sources";

const list: GoldProduct[] = products().map((p) => ({ id: p.id, slug: p.slug, name: p.name, image: p.image ?? null, set: setById(p.setId)?.name ?? null, offers: priceOf(p.id).offers }));
if (!list.some((p) => p.offers.length)) throw new Error("gold: no store price in data/, nothing written");
const h = foldDay(readStoreHistory(), Math.floor(Date.now() / 86_400_000), list);
fs.writeFileSync(HISTORY_FILE, JSON.stringify(h));
const files = buildGold(h, list, (source, market) => sourceNameServer({ source, market }));
for (const m of MARKETS) {
  const file = path.join(PUBLIC_DIR, `gold-${m}.json`);
  const f = files.find((x) => x.market === m);
  if (f) fs.writeFileSync(file, JSON.stringify(f));
  else fs.rmSync(file, { force: true });
}
console.log(`gold: ${files.map((f) => `${f.market} ${f.rows.length} rows, ${f.stores.length} stores`).join("; ") || "no market has enough rows"}; history ${h.through - h.since + 1} days`);
