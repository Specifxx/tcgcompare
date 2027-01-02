// The files the single-game sites copy: one per game, its events and the shops that hold them.
import { PUBLISHED_GAMES, type EventGame, type EventKind } from "./parse";

export type ShopRow = { key: string; name: string; base: string; market: string; city: string | null; province: string | null; country: string; currency: string; read: string };
/** s shop key, d day, t start, n name, k kind, p price in the shop's currency, h the ticket page's handle. */
export type EventRow = { s: string; d: string; t: string | null; n: string; k: EventKind; p: number | null; from?: true | undefined; open: boolean; h: string };
export type EventsFile = { game: EventGame; updated: string; shops: Record<string, Omit<ShopRow, "key">>; events: EventRow[] };

/** A shop we could not read keeps its last events this many days, then they go. */
export const KEEP_DAYS = 3;
const days = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / 86_400_000;

export function assemble(input: {
  today: string;
  now: string;
  shops: ShopRow[];
  rows: (EventRow & { g: EventGame; id: number })[];
  /** Shops answered this run: what they no longer list is gone. */
  readNow: Set<string>;
  last: Map<EventGame, EventsFile | null>;
}): Map<EventGame, EventsFile> {
  const shopOf = new Map(input.shops.map((s) => [s.key, s]));
  const files = new Map<EventGame, EventsFile>();
  for (const game of PUBLISHED_GAMES) {
    const events: EventRow[] = [];
    const seen = new Set<string>();
    for (const { g, id, ...row } of input.rows) {
      if (g !== game) continue;
      // One shop on two domains sells the same product id: show it once.
      const key = `${id} ${row.d} ${row.t ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      events.push(row);
    }
    const old = input.last.get(game);
    for (const row of old?.events ?? []) {
      const shop = old!.shops[row.s];
      if (input.readNow.has(row.s) || row.d < input.today || !shop || days(input.today, shop.read) > KEEP_DAYS || !shopOf.has(row.s)) continue;
      events.push(row);
    }
    events.sort((a, b) => a.d.localeCompare(b.d) || (a.t ?? "99").localeCompare(b.t ?? "99") || a.s.localeCompare(b.s));
    const shops: EventsFile["shops"] = {};
    for (const s of new Set(events.map((e) => e.s))) {
      const { key: _key, name, base, market, city, province, country, currency, read } = { ...shopOf.get(s)!, ...(input.readNow.has(s) ? {} : { read: old!.shops[s].read }) };
      shops[s] = { name, base, market, city, province, country, currency, read };
    }
    files.set(game, { game, updated: input.now, shops, events });
  }
  return files;
}
