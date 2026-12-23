// One card sold out of a deck or a pack, filed under the deck or the pack itself (2026-12-23). Shops file a single with its set's
// words ("Clash of Bravado [MPG015] (Mastery Pack Guardian)", "amuro-ray-c-starter-deck-01-heroic-beginnings-st01"), the matchers read
// those words, and one card stood in a deck's or a pack's price table. A card's code in the title gives some of them away (match.ts
// namesCardCode); most carry none.
//
// TCGplayer's own list names every card of every set the import reads (tcgcsv.ts `names`), so a listing that OPENS with a card's
// name is read against it. That alone is not enough: decks and tins are named after a card ("Mega Lucario ex League Battle Deck"),
// and a card can carry a set's name ("Pharaoh's Servant"). So a listing is refused only when the card's name shares no word with the
// product or its set, is no set's name, does not begin with the game's own name, and the words after it say what the card came out
// of. Rules here may only REFUSE. Read by eye over 80,000 shop links and 137,000 shop titles (DECISIONS.md, 2026-12-23).
import type { GameLine, Product } from "@/lib/site-types";

/** What TCGplayer calls the cards and the sets of one game, each as `plainWords`. */
export interface GameNames {
  cards: Set<string>;
  sets: Set<string>;
}

/** A name as its bare words: no accents, no apostrophes or points, one space between. */
export const plainWords = (s: string): string =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ'’.]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Words a shop's title opens with that are also the name of some card ("Restock", "Champion"): never read as one.
const SELLING_WORDS = new Set(["restock", "release", "foil", "alpha", "beta", "collector", "champion", "special", "tournament", "festival", "judge", "launch", "advent"]);

/** A card's name without what TCGplayer writes behind it ("(Alternate Art)", "[Foil]", " - 199/165"), or null for one that is no
 *  name to look for (three letters, a blank to fill in). */
export function cardNameOf(name: string): string | null {
  if (name.includes("_")) return null;
  const bare = plainWords(name.replace(/\s*[([].*$/, "").replace(/\s+-\s+(?=[^\s]*\d)[A-Z0-9/-]+$/, ""));
  return bare.length >= 4 && !SELLING_WORDS.has(bare) ? bare : null;
}

/** A set's name as shops write it: whole, without the code in front, and each half of "Series: Name". */
export function setNamesOf(name: string): string[] {
  return [name, name.replace(/^[^:]{1,12}:\s*/, ""), ...name.split(/(?::|\s[-–—])\s/)].map(plainWords).filter(Boolean);
}

const LITTLE = new Set(["a", "an", "the", "of", "and", "to", "in", "on", "for", "with", "at", "by", "from", "or", "vs", "s"]);
// Words any game's title opens with before it says anything.
const GENERIC = new Set(["tcg", "ccg", "cg", "ocg", "card", "game", "trading", "games", "the", "pre", "order", "preorder", "presale", "english", "en"]);
// The kinds of product. "Monkey.D.Luffy Starter Deck" is a deck with a card's name, "Amuro Ray Heroic Beginnings" a card with a deck's.
const KIND = new Set(["booster", "pack", "packs", "deck", "decks", "starter", "structure", "start", "trial", "theme", "battle", "commander", "premium", "collection", "special", "edition", "set", "kit", "tin", "promo", "promotion", "pre", "release"]);
// A whole box, a case or a bundle is never one card, whatever it is named after.
const WHOLE = /\b(?:box(?:es)?|cases?|displays?|bundles?|sealed|bo[iî]tes?|cajas?)\b/i;
// "MPW077", "1HP366": a card's number behind its set's letters. A set's own code ("GD06", "BT29") is shorter.
const CARD_NUMBER = /^\d?[a-z]{1,5}\d{3}[a-z]*$/;
// The shop copied an older listing and wrote a new title over it: the link is still the old product's.
const REUSED_LINK = /(?:^|-)(?:copy|copie|kopie|copia)(?:-|$)/;

/** The words a shop puts in front to say which game it is. */
export function gameWords(line: Pick<GameLine, "name" | "short" | "slug" | "ebayQuery" | "crawl" | "ownCrawl">): Set<string> {
  const said = [line.name, line.short, line.slug, line.ebayQuery, ...(line.crawl?.any ?? []), ...(line.ownCrawl?.any ?? [])];
  return new Set(said.flatMap((s) => plainWords(s).split(" ")).filter((w) => !LITTLE.has(w) && !GENERIC.has(w)));
}

export interface CardGame extends GameNames {
  /** `gameWords` of the line. */
  words: ReadonlySet<string>;
}

/** The listing's web address as words, or "" when it says nothing sure. */
const linkWords = (url: string): string => {
  const m = url.match(/\/products?\/([^/?#]+)/) ?? url.match(/\/([^/?#]+)\/?(?:[?#].*)?$/);
  const slug = m ? m[1].toLowerCase() : "";
  return REUSED_LINK.test(slug) ? "" : slug.replace(/[-_]+/g, " ");
};

/**
 * The card a listing is, when it is one card and not the product; else null. The title is read, or the link's words for a row whose
 * source gives no title.
 *
 * - The title's first part is exactly a card's name, and what follows names the product, its set or a card's number:
 *   "Big Blinder [MPW077] [Mastery Pack Warrior]".
 * - The text opens with a card's name of two words or more, and the next word is the product's or its set's own (never only a kind of
 *   product), a number, or a rarity: "amuro ray c starter deck heroic beginnings".
 */
export function singleCardIn(title: string, url: string, product: { name: string; setName: string }, game: CardGame): string | null {
  const text = title || linkWords(url);
  if (!text || WHOLE.test(text)) return null;
  const words = plainWords(text).split(" ");
  const productWords = plainWords(product.name).split(" ");
  // The whole deck in the shop's words, the card on its lid in front: "Isperia, Supreme Judge - First Flight - Starter Commander
  // Deck". Where the deck is its set ("Starter Deck 01: Heroic Beginnings"), a card out of it says the same words.
  const deckOfSet = /\bdecks?\b/.test(plainWords(product.name)) && plainWords(product.setName) !== productWords.join(" ");
  if (deckOfSet && productWords.every((w) => words.includes(w)) && !words.some((w) => CARD_NUMBER.test(w))) return null;
  const own = new Set([...productWords, ...plainWords(product.setName).split(" ")]);
  const isCard = (name: string): boolean => {
    if (!game.cards.has(name) || game.sets.has(name)) return false;
    const said = name.split(" ").filter((w) => !LITTLE.has(w) && !KIND.has(w));
    return said.length > 0 && !game.words.has(name.split(" ")[0]) && !said.some((w) => own.has(w));
  };
  const lead = (w: string) => game.words.has(w) || GENERIC.has(w) || LITTLE.has(w) || /^20\d\d$/.test(w);
  const telling = (w: string) => own.has(w) && !KIND.has(w) && !LITTLE.has(w) && !GENERIC.has(w) && !game.words.has(w);

  if (title) {
    const parts = title.split(/[[\]():|]|\s[-–—]+\s|,\s/).map(plainWords).filter(Boolean);
    const first = parts.findIndex((p) => !p.split(" ").every(lead));
    if (first >= 0 && isCard(parts[first])) {
      const rest = parts.slice(first + 1).join(" ").split(" ");
      if (rest.some((w) => telling(w) || CARD_NUMBER.test(w))) return parts[first];
    }
  }

  let skipped = 0;
  while (skipped < words.length && lead(words[skipped])) skipped++;
  // From inside the skipped words too: a card can open with "The".
  for (let from = 0; from <= skipped; from++) {
    for (let to = Math.min(words.length - 1, from + 9); to >= from + 2; to--) {
      const name = words.slice(from, to).join(" ");
      if (name.split(" ").filter((w) => !LITTLE.has(w)).length < 2 || !isCard(name)) continue;
      // The two words behind it, the game's own aside: a card's second name can stand between ("Lockon Stratos Neil C Starter Deck 07").
      const next = words.slice(to).filter((w) => !game.words.has(w)).slice(0, 2);
      if (next.some((w) => telling(w) || /^\d/.test(w) || (w.length <= 2 && !LITTLE.has(w)))) return name;
    }
  }
  return null;
}

/** `singleCardIn` over the whole catalogue: the names of every game, the lines they belong to, and the sets' names. */
export function singleCardJudge(args: {
  names: ReadonlyMap<string, GameNames>;
  lines: readonly GameLine[];
  /** A product's game (SITE.lines id). */
  lineOf: (p: Product) => string | undefined;
  setNameOf: (p: Product) => string;
}): (title: string, url: string, p: Product) => string | null {
  const games = new Map<string, CardGame>();
  for (const l of args.lines) {
    const n = args.names.get(l.id);
    if (n) games.set(l.id, { ...n, words: gameWords(l) });
  }
  return (title, url, p) => {
    const game = games.get(args.lineOf(p) ?? "");
    return game ? singleCardIn(title, url, { name: p.name, setName: args.setNameOf(p) }, game) : null;
  };
}
