// "Open virtual packs" on a set page (DECISIONS.md, 2026-12-31): the sets whose pull rates someone has published, and their packs in the
// shape the shared opener reads (components/rip). The rates, their named source and the card prices (TCGplayer's market price, by
// product id) are Rip the Box's, our own site, whose static file is asked for on the server, once a day. Never add a set here by
// guessing: it goes in Rip the Box's content/packs.ts with its source first. The same file on TCG Prices and Lorcana Compare.
import type { RipSource } from "@/components/rip/kit";

/** TCGplayer set id -> Rip the Box's file. */
export const VIRTUAL_PACKS: Record<number, string> = {
  24831: "pokemon-delta-reign",
  24819: "riftbound-radiance",
  24740: "lorcana-hyperia-city",
  24722: "pokemon-30th-celebration",
  24683: "magic-the-hobbit",
  24698: "riftbound-vendetta",
  24688: "pokemon-pitch-black",
  24655: "pokemon-chaos-rising",
  24560: "riftbound-unleashed",
  24587: "pokemon-perfect-order",
  24448: "pokemon-phantasmal-flames",
  24344: "riftbound-origins",
  24380: "pokemon-mega-evolution",
};
export const hasVirtualPack = (setId: number): boolean => setId in VIRTUAL_PACKS;
export const packFileUrl = (slug: string): string => `https://ripthebox.com/packs/${slug}.json`;

interface Sealed { id: number; packs: number; cheapest: { cents: number } | null; market: number | null }
/** Rip the Box's file: its pack model and the day's prices. Cards are [TCGplayer id, name, number, US cents]. */
export interface PackFile {
  m: {
    slug: string; game: string; set: string;
    source: { kind: "publisher" | "community"; label: string };
    pools: Record<string, { rarity: string[]; printing: string; has?: string }>;
    slots: { label: string; picks: { pool: string; w: number }[] }[];
    look?: [string, string];
  };
  d: { checked: string; box: Sealed; bundle?: Sealed | null; pools: Record<string, [number, string, string, number][]> };
}
export interface VirtualPack {
  src: RipSource;
  /** Whose rates they are, in a reader's words. */
  rates: string;
  /** The day the prices were read. */
  checked: string;
  /** TCGplayer id of each product that can be opened. */
  ids: Record<string, number>;
}

/** Wrapper colours: our own design, never a publisher's art. */
const LOOK: Record<string, [string, string]> = {
  Riftbound: ["#0e6f69", "#e9b949"],
  "Pokémon": ["#c8322b", "#f3c43a"],
  Magic: ["#36265f", "#d6a243"],
  Lorcana: ["#25245a", "#b996ff"],
};

/** Null when anything a pack needs is missing: no opener is better than a wrong one. */
export function virtualPack(f: PackFile | null | undefined, brand: { back: string[]; site: string }, idPrefix: string): VirtualPack | null {
  if (!f?.m?.slots?.length || !f.d?.box?.packs) return null;
  const { m, d } = f;
  for (const s of m.slots) {
    if (Math.abs(s.picks.reduce((t, p) => t + p.w, 0) - 1) > 0.001) return null;
    if (s.picks.some((p) => !d.pools[p.pool]?.length)) return null;
  }
  const products: RipSource["products"] = [];
  const ids: Record<string, number> = {};
  const add = (key: string, name: string, unit: string, p: Sealed) => {
    products.push({ key, name, unit, packs: p.packs, price: p.cheapest?.cents ?? p.market ?? null });
    ids[key] = p.id;
  };
  add("box", "Booster box", "box", d.box);
  if (d.bundle?.packs) add("bundle", "Booster bundle", "bundle", d.bundle);
  return {
    src: {
      id: `${idPrefix}:${m.slug}`,
      game: m.game,
      set: m.set,
      look: m.look ?? LOOK[m.game] ?? ["#1d2f5e", "#c9d4ea"],
      brand,
      pools: Object.fromEntries(Object.entries(m.pools).map(([k, p]) => {
        const extra = p.has ? ` ${p.has.replace(/[()]/g, "")}` : p.printing === "Foil" ? " foil" : "";
        return [k, {
          label: `${p.rarity.join("/")}${extra}`,
          foil: p.printing !== "Normal" && p.printing !== "any",
          cards: (d.pools[k] ?? []).map(([id, name, , cents]) => ({ id: String(id), name, cents, img: `https://tcgplayer-cdn.tcgplayer.com/product/${id}_200w.jpg`, imgLg: `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg` })),
        }];
      })),
      slots: m.slots,
      products,
    },
    rates: `${m.source.label}${m.source.kind === "community" ? " (an estimate, not official)" : ""}`,
    checked: d.checked,
    ids,
  };
}
