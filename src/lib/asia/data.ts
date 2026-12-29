import fs from "node:fs";
import path from "node:path";
import { productBySlug, products, refCents, setById, summaryOf } from "@/lib/data";
import { lineOfSet } from "@/lib/lines";
import type { Product } from "@/lib/site-types";
import { ASIA_BOXES, asiaGame, type AsiaBox, type AsiaLang } from "./catalog";
import { asiaShop, type AsiaShop } from "./shops";
import type { Edition } from "./match";
import { ASIA_MAX_AGE_H, type AsiaFile, type AsiaRow } from "./rows";

// What the Japanese, Korean and Chinese pages read: data/public/asia.json (scripts/asia-import.ts). A row older than 72 hours is never shown.

let file: AsiaFile | null = null;
function load(): AsiaFile {
  if (file) return file;
  try {
    file = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/public/asia.json"), "utf8")) as AsiaFile;
  } catch {
    file = { at: "", seen: {}, stopped: {}, rows: [] };
  }
  return file;
}
/** Tests put their own file in. */
export const asiaFile = () => load();
export const setAsiaFile = (f: AsiaFile | null) => void (file = f);

export interface ShopPrice extends AsiaRow {
  s: AsiaShop;
  seen: string;
}
export interface Group {
  edition: Edition;
  currency: AsiaShop["currency"];
  /** In stock first, then by price. */
  rows: ShopPrice[];
  live: ShopPrice[];
}

const usable = (r: AsiaRow, lang: AsiaLang, now: number): ShopPrice | null => {
  const s = asiaShop(r.shop);
  const seen = load().seen[r.shop] ?? "";
  if (!s || !s.langs.includes(lang) || !(now - Date.parse(seen) < ASIA_MAX_AGE_H * 3_600_000)) return null;
  return { ...r, s, seen };
};

/** A box's prices for one language, a group per printed language and currency: prices are never converted, so never ranked across the two. */
export function groupsFor(slug: string, lang: AsiaLang, now = Date.now()): Group[] {
  const by = new Map<string, Group>();
  for (const r of load().rows) {
    if (r.slug !== slug) continue;
    const u = usable(r, lang, now);
    if (!u) continue;
    // The Chinese pages take a Korean shop only for boxes printed in Chinese.
    if (lang === "zh" && u.s.country === "KR" && u.ed !== "cn") continue;
    const k = `${u.ed}|${u.s.currency}`;
    if (!by.has(k)) by.set(k, { edition: u.ed, currency: u.s.currency, rows: [], live: [] });
    by.get(k)!.rows.push(u);
  }
  const own: Edition = lang === "ko" ? "ko" : "ja";
  const groups = [...by.values()];
  for (const g of groups) {
    g.rows.sort((a, b) => Number(b.stock) - Number(a.stock) || a.price - b.price);
    g.live = g.rows.filter((r) => r.stock);
  }
  // In stock first, then the language's own edition, then (Chinese) the shop that ships to mainland China.
  return groups.sort((a, b) => Number(b.live.length > 0) - Number(a.live.length > 0) || Number(b.edition === own) - Number(a.edition === own) || Number(b.live.some((r) => r.s.shipsCN)) - Number(a.live.some((r) => r.s.shipsCN)));
}

/** A page people should land on: at least one shop has the box in stock today. */
export const hasLocalPrice = (slug: string, lang: AsiaLang, now = Date.now()) => groupsFor(slug, lang, now).some((g) => g.live.length > 0);
export const boxesIn = (lang: AsiaLang, line?: AsiaBox["line"], now = Date.now()) => ASIA_BOXES.filter((b) => (!line || b.line === line) && productBySlug(b.slug) && hasLocalPrice(b.slug, lang, now));
export const lastRead = () => load().at;

/** The box's own photo: TCGplayer's for a Japanese Pokémon set; for the rest TCGplayer photographs the English box, so a shop's own photo. */
export function photoOf(b: AsiaBox, groups: Group[]): { src: string | null; fallback: string | null } {
  const tcg = productBySlug(b.slug)?.image?.replace("_200w", "_400w") ?? null;
  if (b.line === "pkj") return { src: tcg, fallback: null };
  const shop = groups.flatMap((g) => g.rows).find((r) => r.img)?.img ?? null;
  return { src: shop ?? tcg, fallback: shop ? tcg : null };
}

/** TCGplayer's market price for the same set: the Japanese box for Pokémon Japan, the English box for the other games. US dollars, cents. */
export function tcgplayerOf(b: AsiaBox): { url: string; cents: number | null; edition: "ja" | "en"; id: number } | null {
  const p = productBySlug(b.slug);
  if (!p?.tcgUrl) return null;
  const t = summaryOf(p.id).tcg as Record<string, { market?: number | null } | undefined>;
  const cents = Object.values(t).map((v) => v?.market).find((v): v is number => typeof v === "number" && v > 0) ?? null;
  return { url: p.tcgUrl, cents, edition: b.line === "pkj" ? "ja" : "en", id: p.id };
}
/** The newest English Pokémon booster boxes on sale with a TCGplayer price: what a reader in Japan can only buy abroad. */
export function englishBoxes(k = 6, today = new Date().toISOString().slice(0, 10)): { p: Product; cents: number }[] {
  return products()
    .filter((p) => p.sealedType === "Booster Box" && p.tcgUrl && lineOfSet(setById(p.setId))?.id === "pkm")
    .map((p) => ({ p, cents: refCents(p.id) ?? 0, out: setById(p.setId)?.releasedOn ?? "" }))
    .filter((x) => x.cents > 0 && x.out && x.out <= today)
    .sort((a, b) => b.out.localeCompare(a.out) || a.p.id - b.p.id)
    .slice(0, k);
}
export const gamesIn = (lang: AsiaLang, now = Date.now()) => [...new Set(boxesIn(lang, undefined, now).map((b) => b.line))].map(asiaGame);

export const cnRows = (id: string, now = Date.now()) =>
  load()
    .rows.filter((r) => r.slug === `cn:${id}` && r.stock)
    .map((r) => usable(r, "zh", now))
    .filter((r): r is ShopPrice => !!r);
