// The launch card gallery's data (2026-12-30, owner: "the best quality card gallery ... and same with the other card games"): every card
// of a set about to come out that TCGplayer lists, from TCGCSV's public daily copy, kept in data/launch/<slug>.json by
// scripts/launch-cards.ts. Nothing is typed by hand, so a card listed today is in the gallery after the next read. Which sets, and which
// of TCGplayer's fields hold a card's colour, type and stats, is launches.ts; this file is the same on every site and names no game.
import type { LaunchCard } from "@/components/launch-gallery/LaunchGallery";

export interface LaunchGroup {
  /** TCGplayer category and group (set). */
  category: number;
  group: number;
  /** Said on every card of this group: "Japanese print". */
  tag?: string;
}

export interface Launch {
  slug: string;
  /** The set's own group first; a card of a later group is left out once the first group has the same card. */
  groups: readonly LaunchGroup[];
  fields: {
    /** The first row of filters. */
    colour: string;
    /** The first of these the card has. */
    type: readonly string[];
    /** What the second filter is; the type unless said. */
    kind?: "rarity";
    /** [TCGplayer field, how it is written: "HP {}"]. */
    stats: readonly (readonly [string, string])[];
    /** Printed one after the other as the card's text. */
    text: readonly string[];
  };
  /** Rarities from the top down: cards of the same day are drawn in this order, the rest after them by number. */
  top: readonly string[];
  /** The last day it is read. */
  until: string;
}

export interface TcgProduct {
  productId: number;
  name: string;
  groupId: number;
  imageCount: number;
  extendedData: { name: string; value: string }[];
}

export interface LaunchRow {
  id: number;
  name: string;
  no: string;
  rarity: string;
  type: string;
  colours: string[];
  stats: string;
  text: string;
  tag?: string;
  /** TCGplayer has a picture of it. */
  pic: boolean;
  since: string;
}

/** TCGplayer's rules text is HTML: line breaks kept, tags and entities gone. */
export function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/(\d)([A-Z]{4,})\b/g, "$1 $2") // "+2POWER": TCGplayer's name for an icon
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

/** "Mega Lucario Z ex - 110/078" → "Mega Lucario Z ex": the number is shown beside it. */
export const plainName = (name: string, no: string) => (no ? name.replace(` - ${no}`, "").replace(` (${no.split("/")[0]})`, "").trim() : name);

const numKey = (no: string) => Number(/(\d+)(?!.*-\d)/.exec(no.split("/")[0])?.[1] ?? 1e9);

/** Pure: TCGplayer's products as gallery rows, newest first. A product with no card number is a box, not a card. */
export function launchRows(launch: Launch, products: readonly TcgProduct[], before: readonly LaunchRow[], today: string, firstDay = today): LaunchRow[] {
  const since = new Map(before.map((r) => [r.id, r.since]));
  const rows: (LaunchRow & { g: number })[] = [];
  for (const p of products) {
    const g = launch.groups.findIndex((x) => x.group === p.groupId);
    if (g < 0) continue;
    const f = new Map(p.extendedData.map((x) => [x.name, x.value]));
    const no = f.get("Number")?.trim() ?? "";
    if (!no) continue;
    const { fields } = launch;
    rows.push({
      id: p.productId,
      name: plainName(p.name, no),
      no,
      rarity: f.get("Rarity") ?? "",
      type: fields.type.map((k) => f.get(k)).find(Boolean) ?? "",
      colours: (f.get(fields.colour) ?? "").split(";").map((x) => x.replace(/ - .*/, "").trim()).filter(Boolean),
      stats: fields.stats.flatMap(([k, as]) => (f.get(k) ? [as.replace("{}", f.get(k)!)] : [])).join(" · "),
      text: fields.text.flatMap((k) => (f.get(k) ? [plainText(f.get(k)!)] : [])).join("\n"),
      ...(launch.groups[g].tag ? { tag: launch.groups[g].tag } : {}),
      pic: p.imageCount > 0,
      since: since.get(p.productId) ?? (before.length ? today : firstDay),
      g,
    });
  }
  const rank = (r: LaunchRow) => (launch.top.indexOf(r.rarity) + 1 || launch.top.length + 1);
  const own = new Set(rows.filter((r) => r.g === 0).map((r) => `${r.name}|${r.rarity}`));
  return rows
    .filter((r) => r.g === 0 || !own.has(`${r.name}|${r.rarity}`))
    .sort((a, b) => a.g - b.g || b.since.localeCompare(a.since) || rank(a) - rank(b) || numKey(a.no) - numKey(b.no) || a.no.localeCompare(b.no))
    .map(({ g: _g, ...r }) => r);
}

export const launchPicture = (id: number) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`;

/** The cards with a picture, as the gallery draws them. `link` gives a card's own link (a tagged TCGplayer page, or our page). */
export function toGallery(rows: readonly LaunchRow[], link?: (id: number) => Pick<LaunchCard, "href" | "hrefLabel" | "ad" | "adData"> | null, kind?: "rarity"): LaunchCard[] {
  return rows
    .filter((r) => r.pic)
    .map((r) => ({
      id: String(r.id),
      name: r.name,
      number: r.no,
      line: [kind === "rarity" ? "" : r.rarity, r.type, r.stats].filter(Boolean).join(" · "),
      text: r.text,
      colours: r.colours,
      kind: (kind === "rarity" ? r.rarity : r.type) || undefined,
      img: launchPicture(r.id),
      note: r.tag,
      credit: "Card image: TCGplayer",
      date: r.since,
      ...link?.(r.id),
    }));
}

/** What the order the cards arrive in is called: by day once cards have come on more than one, by rarity until then. */
export const orderLabel = (rows: readonly LaunchRow[]) => (new Set(rows.map((r) => r.since)).size > 1 ? "Newest first" : "Rarest first");
