import type { AsiaFile } from "./rows";
import { ASIA_SHOPS } from "./shops";

/** The ops monitor's reading of data/public/asia.json. */
export function asiaVerdict(f: AsiaFile, now: number): { status: "ok" | "warn" | "fail"; detail: string } {
  const age = (now - Date.parse(f.at)) / 3_600_000;
  if (!(age < 48)) return { status: "fail", detail: f.at ? `last read ${age.toFixed(0)}h ago: see the "Asia prices" step of Refresh prices` : "data/public/asia.json is missing or empty" };
  const late = ASIA_SHOPS.filter((s) => !(now - Date.parse(f.seen[s.key] ?? "") < 48 * 3_600_000)).map((s) => `${s.key}${f.stopped?.[s.key] ? ` (${f.stopped[s.key]})` : ""}`);
  const stock = f.rows.filter((r) => r.stock).length;
  if (late.length === ASIA_SHOPS.length || !stock) return { status: "fail", detail: `no shop gives a price in stock: ${late.join(", ")}` };
  return { status: late.length ? "warn" : "ok", detail: `${stock} prices in stock from ${ASIA_SHOPS.length - late.length} of ${ASIA_SHOPS.length} shops, ${age.toFixed(0)}h old${late.length ? `; not read for two days: ${late.join(", ")}` : ""}` };
}
