// eBay prices on TCG Prices come ONLY from this site's own eBay pass (owner, 2026-12-09: Figure's spare calls on the second
// account's keyset; from 2026-11-14 to then the site had no eBay price at all). A 2026-11 bug report found a sister site's eBay
// listing reused as an "eBay AU" BEST PRICE row: that must never come back. So, script-side (the ops monitor and
// tests/ebay-prices.test.ts read the files with this), an eBay row in data/public is red when:
//   - the import's meta has no eBay pass (meta.ebay null): it cannot be ours;
//   - it has no stated postage, or its check is older than MAX_AGE_H before the data's own time;
// and the pass is red when it spent more than its daily cap.
import fs from "node:fs";
import path from "node:path";

export const MAX_AGE_H = 26;

type Tuple = unknown[];
const isEbay = (t: unknown): t is Tuple => Array.isArray(t) && t[0] === "ebay";

export interface EbayPriceScan {
  offers: number;
  products: number;
  noPostage: number;
  old: number;
}

export function scanEbayPrices(publicDir: string, updatedAt: Date): EbayPriceScan {
  const out: EbayPriceScan = { offers: 0, products: 0, noPostage: 0, old: 0 };
  const products = new Set<string>();
  const dir = path.join(publicDir, "prices");
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
  for (const f of files) {
    const shard = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Record<string, { o?: unknown[] }>;
    for (const [id, e] of Object.entries(shard)) {
      for (const t of (e.o ?? []).filter(isEbay)) {
        out.offers++;
        products.add(id);
        if (t[5] == null) out.noPostage++;
        const at = typeof t[7] === "string" ? new Date(t[7]).getTime() : NaN;
        if (!Number.isFinite(at) || updatedAt.getTime() - at > MAX_AGE_H * 3_600_000) out.old++;
      }
    }
  }
  out.products = products.size;
  return out;
}

export interface EbayMeta {
  day: string;
  calls: number;
  budget: number;
}

export function ebayPriceVerdict(publicDir: string, meta: { updatedAt: string; ebay?: EbayMeta | null }): { status: "ok" | "warn" | "fail"; detail: string } {
  const s = scanEbayPrices(publicDir, new Date(meta.updatedAt));
  const pass = meta.ebay ?? null;
  if (s.offers && !pass) return { status: "fail", detail: `${s.offers} eBay prices on ${s.products} products but no eBay pass of our own: eBay prices come only from this site's keyset` };
  if (s.noPostage || s.old) return { status: "fail", detail: `${s.noPostage} eBay rows without postage, ${s.old} older than ${MAX_AGE_H}h (of ${s.offers})` };
  if (pass && pass.budget > 0 && pass.calls > pass.budget) return { status: "fail", detail: `the eBay pass spent ${pass.calls} calls on ${pass.day}, over its cap of ${pass.budget}` };
  if (!pass) return { status: "ok", detail: "eBay pass off (no keys or TCGPRICES_EBAY_DAILY_CAP): the eBay row is a tagged search" };
  return { status: "ok", detail: `${s.offers} eBay prices on ${s.products} products; ${pass.calls}/${pass.budget} calls on ${pass.day} (Pacific)` };
}
