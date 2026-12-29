// Prices for the Japanese, Korean and Chinese pages (src/lib/asia, DECISIONS.md 2026-12-29) -> data/public/asia.json. Run by
// refresh-prices.yml, never fatal. Reads the shops of lib/asia/shops.ts through polite-http (robots.txt, one request a second a shop, a
// block stops that shop). A shop not read this run keeps its rows until they are 72 hours old. At most one read every ten hours.
import fs from "node:fs";
import { ASIA_SHOPS, type AsiaList, type AsiaShop } from "../src/lib/asia/shops";
import { cafe24, makeshop, ochanoko, shopify, type Listing } from "../src/lib/asia/parse";
import { matchBox, matchCn } from "../src/lib/asia/match";
import { ASIA_MAX_AGE_H, vetRows, type AsiaFile, type AsiaRow } from "../src/lib/asia/rows";
import { RequestBudget, StoreSession, eachStore } from "../src/lib/import/polite-http";

const OUT = "data/public/asia.json";
const now = Date.now();
const prev: AsiaFile = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { at: "", seen: {}, rows: [], stopped: {} };
const force = process.env.ASIA_FORCE === "1";

const pagePath = (l: AsiaList, n: number) => (n === 1 ? l.path : `${l.path}${l.path.includes("?") ? "&" : "?"}page=${n}`);

async function readShop(shop: AsiaShop, budget: RequestBudget, log: string[]): Promise<AsiaRow[]> {
  const s = new StoreSession(shop.base, { budget, perStoreCap: 16 });
  const cache = new Map<string, Listing[]>();
  const rows: AsiaRow[] = [];
  if (shop.platform === "shopify") {
    const m = (await s.getJson("/meta.json")) as { currency?: string } | null;
    if (m?.currency !== shop.currency) throw new Error(`charges ${m?.currency}, not ${shop.currency}`);
  }
  for (const list of shop.lists) {
    for (let n = 1; n <= (list.pages ?? 1); n++) {
      const path = pagePath(list, n);
      let got = cache.get(path);
      if (!got) {
        if (shop.platform === "shopify") got = shopify((await s.getJson(path)) as Parameters<typeof shopify>[0], shop.base, shop.currency !== "JPY");
        else {
          const html = (await s.getText(path)) ?? "";
          got = { ochanoko, makeshop, cafe24 }[shop.platform](html, shop.base);
        }
        // An empty first page is a shop whose pages changed, not a shop with nothing to sell: keep yesterday's rows.
        if (n === 1 && !got.length) throw new Error(`nothing readable on ${path}`);
        cache.set(path, got);
      }
      for (const l of got) {
        const hit = list.line ? matchBox(l.title, { line: list.line, edition: list.edition, boxesOnly: list.boxesOnly }) : null;
        const cn = list.line ? null : matchCn(l.title);
        if (!hit && !cn) {
          if (l.inStock) log.push(`  left out: ${shop.key} ${l.price} ${l.title.slice(0, 90)}`);
          continue;
        }
        rows.push({ slug: hit ? hit.box.slug : `cn:${cn}`, ed: hit ? hit.edition : "cn", shop: shop.key, price: l.price, stock: l.inStock, url: l.url, img: l.image, title: l.title.slice(0, 140) });
      }
    }
  }
  return rows;
}

async function main() {
  if (!force && prev.at && now - Date.parse(prev.at) < 10 * 3_600_000) return console.log(`Asia prices: read ${prev.at}, not due.`);
  const budget = new RequestBudget(120);
  const seen = { ...prev.seen };
  const fresh = new Map<string, AsiaRow[]>();
  const stopped: Record<string, string> = {};
  const log: string[] = [];
  await eachStore(
    ASIA_SHOPS,
    async (shop) => {
      try {
        const rows = await readShop(shop, budget, log);
        fresh.set(shop.key, rows);
        seen[shop.key] = new Date(now).toISOString();
        console.log(`${shop.key}: ${rows.length} boxes, ${rows.filter((r) => r.stock).length} in stock`);
      } catch (e) {
        stopped[shop.key] = (e as Error).message.slice(0, 160);
        console.log(`${shop.key}: not read (${stopped[shop.key]})`);
      }
    },
    3,
  );
  const held = prev.rows.filter((r) => !fresh.has(r.shop) && now - Date.parse(seen[r.shop] ?? "") < ASIA_MAX_AGE_H * 3_600_000);
  const { rows, dropped } = vetRows([...fresh.values()].flat().concat(held));
  if (process.env.ASIA_VERBOSE) console.log([...new Set(log)].join("\n"));
  for (const d of dropped) console.log(`  price refused: ${d.shop} ${d.price} ${d.title}`);
  if (!fresh.size) return console.log("Asia prices: no shop could be read; the file stays as it is.");
  const file: AsiaFile = { at: new Date(now).toISOString(), seen, stopped, rows };
  fs.writeFileSync(OUT, JSON.stringify(file) + "\n");
  console.log(`Asia prices: ${rows.length} rows, ${rows.filter((r) => r.stock).length} in stock, ${budget.used} requests.`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
