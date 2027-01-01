import fs from "node:fs";
import zlib from "node:zlib";
import { eachStore, RequestBudget, StoreSession } from "@/lib/import/polite-http";
const EV = /event|ticket|tournament|torneo|tournoi|turnier|evento|[ée]v[èe]nement|veranstaltung|pre-?release|avant-?premi|pre-?rift|nexus|organi[sz]ed.?play|league|entry|entries|calendar|competition/i;
const NOT = /secret lair|graded|single|sleeve|league of legends|planeswalker event promo/i;
const block = JSON.parse(fs.readFileSync("data/store-blocklist.json", "utf8"));
const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");
const seen = new Set<string>();
const stores = JSON.parse(fs.readFileSync("data/public/stores.json", "utf8")).filter((s: any) => { const h = host(s.base); if (seen.has(h) || block[h] != null) return false; seen.add(h); return true; });
(async () => {
  const budget = new RequestBudget(15000);
  const out: any[] = []; const stat: Record<string, number> = {};
  const deadline = Date.now() + 50 * 60000;
  await eachStore(stores, async (s: any) => {
    const ss = new StoreSession(s.base, { budget, perStoreCap: 14, deadline });
    const rec: any = { ...s, cols: [], items: [] };
    try {
      const cols: any[] = [];
      for (let p = 1; p <= 3; p++) { const r = await ss.getJson<any>(`/collections.json?limit=250&page=${p}`); if (!r?.collections) { if (p === 1) rec.status = "no-json"; break; } cols.push(...r.collections); if (r.collections.length < 250) break; }
      const ev = cols.filter((c) => EV.test(`${c.handle} ${c.title}`) && !NOT.test(`${c.handle} ${c.title}`) && c.products_count !== 0);
      rec.cols = ev.map((c) => [c.handle, c.title, c.products_count]);
      for (const c of ev.slice(0, 8)) { const r = await ss.getJson<any>(`/collections/${c.handle}/products.json?limit=250`); for (const p of r?.products ?? []) if (!rec.items.some((i: any) => i.id === p.id)) rec.items.push({ id: p.id, h: p.handle, t: p.title, ty: p.product_type, tags: p.tags, col: c.handle, up: p.updated_at, pub: p.published_at, b: String(p.body_html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 900), v: (p.variants ?? []).slice(0, 12).map((v: any) => [v.title, v.price, v.available]) }); }
      rec.status ??= "ok";
    } catch (e: any) { rec.status = String(e.reason ?? e.message); }
    stat[rec.status] = (stat[rec.status] ?? 0) + 1;
    out.push(rec);
  }, 10);
  console.log(stat, budget.used, out.reduce((a, r) => a + r.items.length, 0));
  fs.writeFileSync("events-probe.json.gz", zlib.gzipSync(JSON.stringify(out)));
})();
