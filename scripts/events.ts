// Local events for the single-game sites: the tickets shops sell on their own public catalogue, read politely
// (lib/import/polite-http.ts) and by strict rules (lib/events/parse.ts). Writes one file per game for the sites to copy;
// never a publisher's event finder, whose terms forbid copying. DECISIONS.md, 2027-01-02.
//   npx tsx scripts/events.ts <outdir> [--discover]
// <outdir> holds the last run's files (the `events` branch). --discover looks at every shop for event shelves again;
// without it only the shelves that had something last time are read.
import fs from "node:fs";
import path from "node:path";
import { eachStore, RequestBudget, StopStore, StoreSession } from "@/lib/import/polite-http";
import { PUBLISHED_GAMES, readEvents, type EventGame } from "@/lib/events/parse";
import { assemble, type EventRow, type EventsFile, type ShopRow } from "@/lib/events/assemble";

type Known = ShopRow & { base: string; cols: string[] };
const SHELF = /event|ticket|tournament|torneo|tournoi|turnier|evento|[ée]v[èe]nement|veranstaltung|pre-?release|avant-?premi|pre-?rift|nexus|organi[sz]ed.?play|league|entry|entries|calendar|competition/i;
const NOT_SHELF = /secret lair|graded|single|sleeve|league of legends|promo|entry.?grade|advent/i;
const SHELVES = 8;

const out = process.argv[2];
if (!out) throw new Error("usage: events.ts <outdir> [--discover]");
const discover = process.argv.includes("--discover") || !fs.existsSync(path.join(out, "shops.json"));
const readJson = <T,>(f: string, fallback: T): T => (fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as T) : fallback);
const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const block = readJson<Record<string, unknown>>("data/store-blocklist.json", {});
  const known = new Map(readJson<Known[]>(path.join(out, "shops.json"), []).map((s) => [s.key, s]));
  const seen = new Set<string>();
  const stores = (discover ? readJson<{ key: string; name: string; base: string; market: string }[]>("data/public/stores.json", []) : [...known.values()]).filter((s) => {
    const h = host(s.base);
    if (seen.has(h) || h in block) return false;
    return seen.add(h);
  });
  const budget = new RequestBudget(discover ? 15_000 : 5_000);
  const deadline = Date.now() + (discover ? 60 : 30) * 60_000;
  const read = new Map<string, { shop: Known; rows: (EventRow & { g: EventGame; id: number })[] }>();
  const gone = new Set<string>();
  const stopped: Record<string, number> = {};

  await eachStore(stores, async (s) => {
    const http = new StoreSession(s.base, { budget, perStoreCap: 16, deadline });
    const was = known.get(s.key);
    try {
      let cols = was?.cols ?? [];
      if (discover) {
        const all: { handle: string; title: string; products_count?: number }[] = [];
        for (let p = 1; p <= 3; p++) {
          const r = await http.getJson<{ collections?: typeof all }>(`/collections.json?limit=250&page=${p}`);
          if (!r?.collections) break;
          all.push(...r.collections);
          if (r.collections.length < 250) break;
        }
        cols = all.filter((c) => SHELF.test(`${c.handle} ${c.title}`) && !NOT_SHELF.test(`${c.handle} ${c.title}`) && c.products_count !== 0).map((c) => c.handle).slice(0, SHELVES);
      }
      if (!cols.length) return void gone.add(s.key);
      const meta = was?.currency && !discover ? was : null;
      const m = meta ? null : await http.getJson<{ city?: string; province?: string; country?: string; currency?: string }>("/meta.json");
      // No currency, no price; no country, no place to show it in.
      if (!meta && (!m?.currency || !m.country)) return void gone.add(s.key);
      const shop: Known = {
        key: s.key, name: s.name, base: s.base, market: s.market,
        city: meta?.city ?? (m?.city?.trim() || null), province: meta?.province ?? (m?.province?.trim() || null),
        country: meta?.country ?? m!.country!, currency: meta?.currency ?? m!.currency!, read: today, cols: [],
      };
      const ids = new Set<number>();
      const rows: (EventRow & { g: EventGame; id: number })[] = [];
      for (const c of cols) {
        let any = false;
        for (let page = 1; page <= 2; page++) {
          const r = await http.getJson<{ products?: { id: number; handle: string; title: string; product_type?: string; tags?: string[]; published_at?: string; variants?: { title: string; price: string; available: boolean }[] }[] }>(`/collections/${encodeURIComponent(c)}/products.json?limit=250&page=${page}`);
          for (const p of r?.products ?? []) {
            const hit = readEvents({ title: p.title, type: p.product_type, tags: p.tags, collection: c, published: p.published_at, variants: p.variants ?? [] }, s.market, today);
            if (!hit) continue;
            any = true;
            if (ids.has(p.id)) continue;
            ids.add(p.id);
            for (const e of hit.events) rows.push({ g: hit.game, id: p.id, s: s.key, d: e.date, t: e.time, n: e.name, k: e.kind, p: e.price, from: e.from || undefined, open: e.open, h: p.handle });
          }
          if ((r?.products?.length ?? 0) < 250) break;
        }
        if (any || !discover) shop.cols.push(c);
      }
      if (!shop.cols.length) return void gone.add(s.key);
      read.set(s.key, { shop, rows });
    } catch (e) {
      const why = e instanceof StopStore ? e.reason : "error";
      stopped[why] = (stopped[why] ?? 0) + 1;
    }
  }, 8);

  fs.mkdirSync(out, { recursive: true });
  const shops = new Map<string, Known>();
  for (const [k, s] of known) if (!gone.has(k)) shops.set(k, s);
  for (const [k, r] of read) shops.set(k, r.shop);
  const rows = [...read.values()].flatMap((r) => r.rows);
  const last = new Map(PUBLISHED_GAMES.map((g) => [g, readJson<EventsFile | null>(path.join(out, `${g}.json`), null)]));
  const files = assemble({ today, now: new Date().toISOString(), shops: [...shops.values()], rows, readNow: new Set([...read.keys(), ...gone]), last });
  const counts: Record<string, number> = {};
  for (const [g, f] of files) counts[g] = f.events.length;
  const before = [...last.values()].reduce((n, f) => n + (f?.events.length ?? 0), 0);
  const after = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(JSON.stringify({ discover, stores: stores.length, read: read.size, stopped, requests: budget.used, before, after, counts }, null, 1));
  // A broken run must not empty ten sites.
  if (after < 200 || after < before * 0.4) throw new Error(`only ${after} events (${before} before): keeping the last files`);
  for (const [g, f] of files) fs.writeFileSync(path.join(out, `${g}.json`), JSON.stringify(f));
  fs.writeFileSync(path.join(out, "shops.json"), JSON.stringify([...shops.values()].sort((a, b) => a.key.localeCompare(b.key))));
  fs.writeFileSync(path.join(out, "meta.json"), JSON.stringify({ updated: new Date().toISOString(), counts, stopped, requests: budget.used }));
}
main().catch((e) => { console.error(e); process.exit(1); });
