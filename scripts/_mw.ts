import fs from "node:fs";
import { movers, setById, summaryOf, products } from "@/lib/data";
import { lineOfSet } from "@/lib/lines";
const m = movers(7, 2000);
const lineOfP = (p: any) => lineOfSet(setById(p.setId))?.id ?? "?";
const row = (r: any) => ({ name: r.p.name, slug: r.p.slug, usd: (r.cents / 100).toFixed(2), ch: r.change, st: summaryOf(r.p.id).inStockSources, line: lineOfP(r.p) });
const up = m.up.map(row).filter((r) => r.st >= 3), down = m.down.map(row).filter((r) => r.st >= 3);
const byId = new Map(products().map((p: any) => [p.id, p]));
const stores = new Map(JSON.parse(fs.readFileSync("data/public/stores.json", "utf8")).map((s: any) => [s.key, s]));
const since = Date.parse("2026-11-30T13:00:00Z");
const drops = JSON.parse(fs.readFileSync("data/public/sniper-drops.json", "utf8")).drops
  .filter((d: any) => d.kind === "drop" && Date.parse(d.at) >= since && d.pct >= 5 && byId.has(d.p))
  .map((d: any) => { const p: any = byId.get(d.p); const s: any = stores.get(d.s); return { name: p.name, slug: p.slug, line: lineOfP(p), pct: d.pct, c: d.c, was: d.was, store: s?.name, market: s?.market, at: d.at }; });
console.log(JSON.stringify({ up, down, drops }));
