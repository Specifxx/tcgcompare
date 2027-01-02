import { codeKey, findSets, setCodes, type FindSet } from "@/lib/card-find";
import { products, refCents, setById, sets, summaryOf } from "@/lib/data";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";

// What a search finds besides products: the SET its words name ("obsidian flames", "GD07") and the set a CARD NUMBER belongs to
// ("GD01-001", "LOB-EN001", "SOR 012"). This site lists sealed product, so a card's number used to find nothing at all; now it finds the
// boxes and packs that card comes from. Engine code: no game named. The same file on the sealed card sites. DECISIONS.md, 2027-01-02.
export interface NamedHit {
  slug: string;
  href: string;
  name: string;
  set: string;
  image: string | null;
  price: string;
  kind: string;
  number: null;
  rarity: null;
}
export interface Named {
  /** The card number that was read, when that is how the set was found. */
  card: string | null;
  sets: NamedHit[];
  /** With `card`: the sealed product of its set, most widely stocked first. */
  hits: NamedHit[];
}
type CodedSet = Pick<FindSet, "name" | "abbr">;

const esc = (s: string) => s.replace(/[^a-z0-9]/g, "\\$&");

/** The sets a card number names, and the number as it was typed; null when there is none, or when the code belongs to more than three sets. */
export function setsOfNumber<T extends CodedSet>(all: readonly T[], query: string): { card: string; sets: T[] } | null {
  const q = query.normalize("NFKC").replace(/[‐-―]/g, "-").trim();
  // "12/204 14" and "12/204 • EN • 14": the card's place in its set, then the set's own number.
  const tail = /^(\d{1,3}\s*\/\s*\d{2,3})[^a-z0-9]+(?:en[^a-z0-9]+)?([a-z]?\d{1,2})$/i.exec(q);
  let best: { len: number; card: string; sets: T[] } | null = null;
  for (const s of all) {
    for (const code of setCodes({ name: s.name, abbr: s.abbr && /^[A-Z0-9][A-Z0-9-]{0,6}$/.test(s.abbr) ? s.abbr : null })) {
      let card: string | null = null;
      if (tail) card = codeKey(tail[2]) === code ? q : null;
      else if (/[a-z]/.test(code)) {
        // A code ending in a figure needs a gap before the card's own number ("GD01-001"); one ending in a letter does not ("WTR001").
        const c = esc(code).replace(/^([a-z]+)(?=\d)/, "$1[-_ ]?0*");
        const gap = /\d$/.test(code) ? "[-_ ]" : "[-_ ]?";
        card = new RegExp(`(?<![a-z0-9])${c}${gap}(?:[a-z]{2}|[aeg])?\\d{1,4}[a-z]?(?![a-z0-9])`, "i").exec(q)?.[0] ?? null;
      }
      if (!card) continue;
      if (!best || code.length > best.len) best = { len: code.length, card, sets: [s] };
      else if (code.length === best.len && !best.sets.includes(s)) best.sets.push(s);
    }
  }
  return best && best.sets.length <= 3 ? { card: best.card.toUpperCase(), sets: best.sets } : null;
}

let listed: (FindSet & { id: number })[] | null = null;
/** Every set with a page: one that has sealed product. */
function listedSets() {
  if (listed) return listed;
  const n = new Map<number, number>();
  for (const p of products()) if (p.kind === "sealed" && p.sealedType !== "Insert") n.set(p.setId, (n.get(p.setId) ?? 0) + 1);
  return (listed = sets()
    .filter((s) => n.has(s.id))
    .map((s) => ({ id: s.id, slug: s.slug, name: s.name, abbr: s.code || null, cards: n.get(s.id)!, released: s.releasedOn ?? null })));
}

/**
 * `top`: the sets of the first products the words found (empty when they found none). A set is offered when the words are its name or code,
 * or when every one of those products is from it. Only a search that found nothing is read as a card number.
 */
export function searchSets(q: string, top: readonly number[], limit: number): Named {
  const all = listedSets();
  const row = (s: FindSet): NamedHit => ({ slug: `set-${s.slug}`, href: `/sets/${s.slug}`, name: s.name, set: `Set · ${s.cards === 1 ? "1 product" : `${s.cards} products`}${s.released ? ` · ${s.released.slice(0, 4)}` : ""}`, image: null, price: "", kind: "set", number: null, rarity: null });
  if (!top.length) {
    const num = setsOfNumber(all, q);
    if (num) {
      const ids = new Set(num.sets.map((s) => s.id));
      const hits = products()
        .filter((p) => ids.has(p.setId) && p.kind === "sealed" && p.sealedType !== "Insert")
        .sort((a, b) => summaryOf(b.id).inStockSources - summaryOf(a.id).inStockSources || (refCents(b.id) ?? 0) - (refCents(a.id) ?? 0))
        .slice(0, limit)
        .map((p): NamedHit => ({ slug: p.slug, href: `/card/${p.slug}`, name: shortName(p.name), set: setById(p.setId)?.name ?? "", image: p.image, price: money(refCents(p.id)), kind: p.kind, number: null, rarity: null }));
      return { card: num.card, sets: num.sets.map(row), hits };
    }
  }
  const one = top.length > 0 && top.every((id) => id === top[0]) ? top[0] : null;
  const named = findSets(all, q, 3).filter((s) => s.exact || all.find((x) => x.slug === s.slug)?.id === one);
  return { card: null, sets: named.slice(0, 2).map((s) => row(all.find((x) => x.slug === s.slug)!)), hits: [] };
}
