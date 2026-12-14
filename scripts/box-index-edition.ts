// The Booster Box Index (lib/box-index.ts, DECISIONS.md "The Booster Box Index"): writes one frozen edition to
// data/box-index/<id>.json from this site's committed offers plus New Zealand from DexCompare's and MTG Compare's
// published offers (checked out under SISTER_DIR, as the import does). Run by hand after a data release, once a month:
//   SISTER_DIR=.. npx tsx scripts/box-index-edition.ts --id 2026-12 [--fx '{"date":"2026-12-11","perUsd":{...}}'] [--dry]
// Without --fx it asks the ECB reference rates from frankfurter.dev. It refuses to overwrite a published edition
// (--force only before it is published).
import fs from "node:fs";
import path from "node:path";
import { meta, priceOf, products, setById } from "@/lib/data";
import { lineOfSet } from "@/lib/lines";
import { SITE } from "@/site.config";
import { MAX_AGE_H, tcgIdOfImage } from "@/lib/import/sisters";
import { BOX_CURRENCY, BOX_MARKETS, buildBoxes, indexOf, type BoxEdition, type BoxIn, type BoxOfferIn } from "@/lib/box-index";

const arg = (k: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const flag = (k: string) => process.argv.includes(`--${k}`);

async function rates(): Promise<{ date: string; perUsd: Record<string, number> }> {
  const given = arg("fx");
  if (given) return JSON.parse(given);
  const want = BOX_MARKETS.map((m) => BOX_CURRENCY[m]).filter((c) => c !== "USD").join(",");
  const r = await fetch(`https://api.frankfurter.dev/v1/latest?base=USD&symbols=${want}`);
  if (!r.ok) throw new Error(`frankfurter ${r.status}`);
  const d = (await r.json()) as { date: string; rates: Record<string, number> };
  return { date: d.date, perUsd: d.rates };
}

/** New Zealand offers of the sealed sisters, keyed by TCGplayer product id (one sister product per photo id, fresh stores only). */
function nzOffers(root: string): Map<number, BoxOfferIn[]> {
  const out = new Map<number, BoxOfferIn[]>();
  const sisters = [
    { data: "CompareEmpire/apps/dexcompare-sealed/data/public", stores: "CompareEmpire/apps/dexcompare-sealed/src/data/stores.json" },
    { data: "mtgcompare/data/public", stores: "mtgcompare/src/data/stores.json" },
  ];
  for (const s of sisters) {
    const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(path.join(root, f), "utf8")) as T;
    const names = new Map(read<{ key: string; name: string }[]>(s.stores).map((x) => [x.key, x.name]));
    const m = read<{ generatedAt?: string; seen?: Record<string, string> }>(`${s.data}/meta.json`);
    const now = Date.parse(m.generatedAt ?? "");
    const fresh = (store: string) => (now - Date.parse(m.seen?.[store] ?? m.generatedAt ?? "")) / 3_600_000 <= MAX_AGE_H;
    const prods = read<{ id: string; imageUrl?: string | null }[]>(`${s.data}/products.json`);
    const count = new Map<number, number>();
    for (const p of prods) {
      const id = tcgIdOfImage(p.imageUrl);
      if (id != null) count.set(id, (count.get(id) ?? 0) + 1);
    }
    const idOf = new Map<string, number>();
    for (const p of prods) {
      const id = tcgIdOfImage(p.imageUrl);
      if (id != null && count.get(id) === 1) idOf.set(p.id, id);
    }
    type Row = { productId: string; store: string; market: string; url: string; priceCents: number; inStock: boolean; preorder?: boolean };
    for (const o of read<Row[]>(`${s.data}/offers.json`)) {
      const id = idOf.get(o.productId);
      if (o.market !== "NZ" || id == null || !names.has(o.store) || !fresh(o.store)) continue;
      const list = out.get(id) ?? [];
      list.push({ market: "NZ", currency: "NZD", cents: o.priceCents, store: names.get(o.store)!, url: o.url, inStock: !!o.inStock, preorder: !!o.preorder });
      out.set(id, list);
    }
  }
  return out;
}

async function main() {
  const id = arg("id");
  if (!id || !/^\d{4}-\d{2}$/.test(id)) {
    console.error("usage: box-index-edition.ts --id yyyy-mm [--fx json] [--dry] [--force]");
    process.exit(2);
  }
  const root = process.env.SISTER_DIR;
  if (!root) throw new Error("SISTER_DIR must point at the folder holding CompareEmpire and mtgcompare");
  const out = path.join(process.cwd(), "data", "box-index", `${id}.json`);
  if (fs.existsSync(out) && !flag("force") && !flag("dry")) {
    console.error(`${out} exists: an edition is frozen once written (--force only before it is published)`);
    process.exit(1);
  }
  const fx = await rates();
  const nz = nzOffers(root);
  const storeName = new Map(SITE.stores.map((s) => [s.key, s.name]));
  const input: BoxIn[] = [];
  for (const p of products()) {
    if (p.sealedType !== "Booster Box") continue;
    const set = setById(p.setId);
    const line = lineOfSet(set);
    if (!set || !line) continue;
    const offers: BoxOfferIn[] = priceOf(p.id)
      .offers.filter((o) => storeName.has(o.source))
      .map((o) => ({ market: o.market, currency: o.currency, cents: o.cents, store: storeName.get(o.source)!, url: o.url, inStock: o.inStock, preorder: o.preorder, stale: o.stale, printing: o.printing && o.printing !== "Normal" ? o.printing : undefined }));
    offers.push(...(nz.get(p.id) ?? []));
    input.push({ id: p.id, name: p.name, slug: p.slug, game: line.name, gameSlug: line.slug, set: set.name, releasedOn: set.releasedOn, offers });
  }
  const priceDate = (meta()?.updatedAt ?? new Date().toISOString()).slice(0, 10);
  const boxes = buildBoxes(input, priceDate, fx.perUsd);
  const [y, mo] = id.split("-").map(Number);
  const month = new Date(Date.UTC(y, mo - 1, 1)).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  const ed: BoxEdition = {
    v: 1, id, title: arg("title") ?? `Booster Box Index, ${month} ${y}`, published: new Date().toISOString().slice(0, 10), priceDate,
    fx: { date: fx.date, source: "European Central Bank reference rates", perUsd: fx.perUsd }, boxes, corrections: [],
  };
  console.log(`box index ${id}: ${boxes.length} boxes; ` + BOX_MARKETS.map((m) => `${m} ${indexOf(boxes, m, fx.perUsd)}`).join(", "));
  if (flag("dry")) return;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(ed, null, 1) + "\n");
  console.log(`wrote ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
