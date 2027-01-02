import { NextResponse } from "next/server";
import { products, refCents, setById } from "@/lib/data";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";
import { tokens } from "@/lib/slug";
import { searchSets } from "@/lib/search-sets";
import { lineById } from "@/lib/lines";
import { kitBestByMarket, kitImage, kits } from "@/lib/kits";
import { expandWords, suggestQuery } from "@/lib/search-fuzzy";
import { rankProducts } from "@/lib/home-demand";
import { BX_START } from "@/lib/bx-boot";
import { orderSealed } from "@/lib/sealed-rank";

// A plain function on Vercel caches only through its CDN header (Rift Compare,
// "Cached pages refresh every 6 to 24 hours"): six hours at the edge.
export const dynamic = "force-dynamic";

// Each product's search tokens, built once per server instance: tokenising all
// ~17,000 names on every query cost ~40 ms of CPU per keystroke.
/** A game's name as people type it: "Yu-Gi-Oh!" is also "yugioh". */
const gameWords = (line: string | null | undefined) => {
  const l = lineById(line);
  return l ? `${l.name} ${l.short} ${l.name.replace(/[^a-z0-9 ]/gi, "")}` : "";
};
let index: { hay: string[]; set: Set<string> }[] | null = null;
function haystacks() {
  return (index ??= products().map((p) => {
    // The game's own name too (2026-12-22): "one piece booster box" found only the two sets with "One Piece" in their name.
    const hay = tokens(`${p.name} ${setById(p.setId)?.name ?? ""} ${setById(p.setId)?.code ?? ""} ${p.number ?? ""} ${gameWords(setById(p.setId)?.line)}`);
    return { hay, set: new Set(hay) };
  }));
}

// What breaks a tie between products that match the words equally (2026-12-22): how wanted the product is (lib/home-rank.ts:
// page views, buy clicks, stores in stock, how new), from 0 to 3. It was the price, so "booster box" opened with a US$4,051
// box from 2022 and the newest sets' boxes, the ones people come for, were not on the list at all.
let wanted: Float32Array | null = null;
function wantedness() {
  if (wanted) return wanted;
  const all = products();
  const at = new Map(all.map((p, i) => [p.id, i]));
  wanted = new Float32Array(all.length);
  rankProducts(all).forEach((p, pos) => {
    const i = at.get(p.id);
    if (i != null) wanted![i] = 3 * (1 - pos / all.length);
  });
  return wanted;
}

let vocab: Map<string, number> | null = null;
/** Every word the catalogue's names, sets and codes hold, with how many products carry it ("did you mean"). */
function words() {
  if (vocab) return vocab;
  vocab = new Map();
  for (const { set } of haystacks()) for (const t of set) if (t.length >= 3 && !/^\d+$/.test(t)) vocab.set(t, (vocab.get(t) ?? 0) + 1);
  return vocab;
}

let kitIndex: Set<string>[] | null = null;
/** Model kits (SITE.kits) whose name, grade, scale or JAN hold every word. */
function kitHits(want: string[], limit: number) {
  if (!want.length) return [];
  const all = kits();
  const idx = (kitIndex ??= all.map((k) => new Set(tokens(`${k.name} ${k.grade ?? ""} ${k.scale ?? ""} ${k.jan}`))));
  const out = [];
  for (let i = 0; i < all.length && out.length < limit; i++) {
    const set = idx[i];
    if (!want.every((w) => set.has(w) || [...set].some((h) => h.startsWith(w)))) continue;
    const k = all[i];
    const best = kitBestByMarket(k.jan)[0];
    out.push({ slug: k.slug, href: `/kit/${k.slug}`, name: k.name, set: "Model kit", image: k.image ? kitImage(k.image, 120) : null, price: best ? money(best.cents, best.currency) : "—", kind: "kit", number: null, rarity: null });
  }
  return out;
}

// A case, display or "set of N" holds several of the product; its price outranked the box itself, so "booster box" listed
// cases first (owner, 2026-11-26: sealed search must find the product). Multiples rank under the single unit unless the
// words ask for them ("booster box case", "display").
// "Booster Display" is the box itself on Bandai's and Lorcana's shelves, so only a display of decks, tins or packs counts.
const isBulk = (name: string) => /\b(case|set of \d+)\b|\(\d+\s*(boxes|packs|decks)\)|(?<!booster )\bdisplay\b/i.test(name);
const asksBulk = (q: string) => /\b(case|cases|display|displays|set of)\b/i.test(q);

export function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").slice(0, 80);
  const bulkUnwanted = !asksBulk(q);
  // /sealed's keyword box (SealedSearch.tsx) asks for sealed product only.
  const onlySealed = u.searchParams.get("kind") === "sealed";
  const limit = Math.min(60, Number(u.searchParams.get("limit") ?? 8) || 8);
  const want = tokens(q);
  if (u.searchParams.get("kind") === "kit")
    return NextResponse.json({ hits: kitHits(want, limit) }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  const numQ = q.match(/\d+\s*\/\s*\d+|[A-Z]{1,4}\d{0,2}-\d{2,3}/i)?.[0]?.replace(/\s/g, "").toUpperCase();
  const idQ = /^\s*\d{5,14}\s*$/.test(q) ? q.trim() : null;
  const all = products();
  const idx = want.length ? haystacks() : [];
  const pop = want.length ? wantedness() : new Float32Array(0);
  const run = (ws: string[]) => {
    const scored: { s: number; i: number }[] = [];
    if (!ws.length) return scored;
    all.forEach((p, i) => {
      if (onlySealed && p.kind !== "sealed") return;
      const { hay, set } = idx[i];
      let hit = 0;
      for (const w of ws) if (set.has(w) || hay.some((h) => h.startsWith(w))) hit++;
      if (numQ && p.number?.toUpperCase() === numQ) hit += ws.length;
      // A barcode or TCGplayer id typed whole finds its product (lib/gtin.ts): exact only, so "2025" matches no id.
      if (idQ && (p.upc === idQ || (p.upc && p.upc.replace(/^0/, "") === idQ.replace(/^0/, "")) || String(p.id) === idQ)) hit = ws.length + 2;
      if (hit < ws.length) return;
      scored.push({ s: hit * 10 + pop[i] + (p.kind === "card" ? 0.5 : 0) - (bulkUnwanted && isBulk(p.name) ? 3 : 0), i });
    });
    return scored;
  };
  // Owner's UX review (2026-11-23, P0 5): the words as typed; then with shorthand spelled out (ETB, UPC, BB…); then each word
  // that matches nothing swapped for the nearest catalogue word ("charizrd" → charizard), said on the page as "Showing results
  // for". Nothing at all: the most bought products, marked `popular`, never a dead end.
  let scored = run(want);
  let corrected: string | null = null;
  if (!scored.length && want.length && !idQ) {
    const expanded = expandWords(want);
    if (expanded.join(" ") !== want.join(" ")) {
      scored = run(expanded);
      if (scored.length) corrected = expanded.join(" ");
    }
    if (!scored.length) {
      const known = (w: string) => idx.some(({ hay, set }) => set.has(w) || hay.some((h) => h.startsWith(w)));
      const fix = suggestQuery(expanded, words(), known);
      if (fix) {
        scored = run(fix.split(" "));
        if (scored.length) corrected = fix;
      }
    }
  }
  scored.sort((a, b) => b.s - a.s);
  const shape = (p: (typeof all)[number]) => ({ id: p.id, slug: p.slug, href: `/card/${p.slug}`, name: shortName(p.name), set: setById(p.setId)?.name ?? "", image: p.image, price: money(refCents(p.id)), kind: p.kind, number: p.number, rarity: p.rarity });
  const hits = scored.slice(0, limit).map(({ i }) => shape(all[i]));
  // Kits fill what the cards leave: "hg aerial" finds the kit, "aerial" the card first.
  const all2 = [...hits, ...kitHits(want, Math.max(0, limit - hits.length))];
  // Boxes and cases W3 (owner, 2026-12-18; lib/sealed-rank.ts): a search about one set (the top three hits share it, or the query
  // names a sealed type) also returns that set's case and box with a live TCGplayer price, at most two. The browser puts them first
  // only for the programme's "on" arm (SearchBox.tsx), so the CDN copy is one for everyone.
  const top = scored.slice(0, 3).map(({ i }) => all[i].setId);
  const leadSet = Date.now() >= Date.parse(BX_START) && top.length ? (top.every((x) => x === top[0]) || /\b(box|boxes|case|cases|display|etb|bundle|sealed)\b/i.test(q) ? top[0] : null) : null;
  const lead =
    leadSet != null
      ? orderSealed(
          all.filter((p) => p.setId === leadSet && p.kind === "sealed"),
          (p) => ({ set: String(p.setId), type: `${p.sealedType ?? ""} ${p.name}`, pop: refCents(p.id) ?? 0, live: refCents(p.id) != null }),
          { limit: 2, tiers: [0, 1] },
        ).map(shape)
      : [];
  const popular = !all2.length && want.length ? rankProducts(all.filter((p) => p.kind === "sealed")).slice(0, Math.min(limit, 8)).map(shape) : [];
  // The set the words name, and for a card's number ("GD01-001") the set it is from with its sealed product (lib/search-sets.ts).
  const named = want.length ? searchSets(q, !all2.length ? [] : scored.slice(0, 3).map(({ i }) => all[i].setId), limit) : null;
  if (named?.card) return NextResponse.json({ hits: named.hits, sets: named.sets, card: named.card }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  return NextResponse.json({ hits: all2, ...(named?.sets.length ? { sets: named.sets } : {}), ...(corrected ? { corrected } : {}), ...(popular.length ? { popular } : {}), ...(lead.length ? { lead } : {}) }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
}
