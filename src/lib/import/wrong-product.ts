// A store listing that is a PART of a box or a foreign edition, under a TCGplayer product id that is the whole box.
// Found live on TCG Prices (2026-12-14, Booster Box Index): "Podelta Reign Half Booster Box" (SG) on the Delta Reign
// booster box, "Pokemon TCG ME05 Pitch Black 18 Pack Booster Box" (SG) on the Pitch Black booster box, "18er Display"
// (DE) on the Paradox Rift booster box, "Slim Booster Box Chinesische Version" (EU) on the Riftbound Origins box.
// The matchers read the number and the name, so a half box (same name, fewer packs) and a German or Chinese box
// (same name, another language) got through. Rules here may only REFUSE: a listing is judged by its title and its
// URL slug (the handle a shop wrote), against the product's own name. Never loosen a matcher with this file.
import { handleOf, isForeign } from "./match";

/** Pack counts that name a part box in a shop's words. */
// Only 18 is judged, and only for Pokémon: its standard booster box is 36 packs, so 18 is half of it. Other games print
// 18-pack and 12-pack boxes as their own product (a Jumpstart box, a Final Fantasy box), so they are not judged here.
const PART_COUNTS = new Set([18]);

// German, French, Italian and Spanish words for the languages whose box is the same product name. No catalogue name
// carries one of these (checked against the product names on 2026-12-14).
const OTHER_LANGUAGE = /\b(chinesisch\w*|japanisch\w*|koreanisch\w*|deutsch\w*|franz[oö]sisch\w*|spanisch\w*|italienisch\w*|japonais\w*|chinois\w*|cor[eé]en\w*|cinese|chino)\b/i;

// Bandai's "J" after a One Piece / Bandai set code ("OP-18 J Booster Box", "OP18J", "[J]"), and a French shop's
// trailing "fr" / "jp" in its handle ("display-la-domination-de-dieu-op18-jp", "deck-one-piece-st34-fr"). Smoke and
// Mirrors' "The World's Strongest Warriors OP-18 J" box sat as the cheapest English OP-18 box (2026-12-17).
const EDITION_MARK = /\b(?:op|eb|prb|st)[-\s]?\d{2}[-\s]?j\b|[([]\s*j\s*[)\]]|\s(?:fr|vf|jp)\s*$/i;

// A title that says English in any shop's language: its handle is then not read for a language (a German shop's
// "Paldean Fates Booster Bundle Englisch" keeps the handle of the German listing it was copied from).
const SAYS_ENGLISH = /\b(english|englisch|ingl[eé]s|anglais|inglese|engels|engelsk)\b|[([]\s*(?:en|eng)\s*[)\]]/i;
// Magic's "Traditional Foil" is a finish, not Traditional Chinese.
const plain = (s: string) => s.replace(/\btraditional\s+foil\b/gi, "foil");

/** Another language's edition, by `isForeign` over the title, and over the handle unless the title says English. */
function otherEdition(title: string, words: string, name: string): boolean {
  if (isForeign(plain(name))) return false;
  if (isForeign(plain(title)) || /\b(?:op|eb|prb|st)[-\s]?\d{2}[-\s]?j\b|[([]\s*j\s*[)\]]/i.test(title)) return true;
  if (SAYS_ENGLISH.test(title)) return false;
  return isForeign(plain(words)) || EDITION_MARK.test(words);
}

// "18 pack", "18-pack", "18er", "24 boosterpacks", "36 booster packs", "18er Display". A bare "16 booster" is a set code
// ("OP-16 Booster Box"), not a count, so it is not read.
const COUNT = /(?<![\d.])(\d{1,3})[ -]?(?:er|boosterpacks?|booster packs?|packs?)\b/gi;

/** The text a shop wrote for the product: its title and the handle in its URL (hyphens read as spaces). */
export function listingWords(title: string, url: string): string {
  let slug = "";
  try {
    slug = handleOf(url);
  } catch {
    slug = "";
  }
  return `${title} ${slug}`.toLowerCase();
}

const countsIn = (s: string): Set<number> => {
  const out = new Set<number>();
  for (const m of s.matchAll(COUNT)) out.add(parseInt(m[1], 10));
  return out;
};

/** Lines whose catalogue is itself in another language (TCGplayer's Pokémon Japan): a "Japanese" listing is the product. */
export const NATIVE_LANGUAGE_LINES = new Set(["pkj"]);

/** A reason the listing is another product than the TCGplayer product it is filed under, or null. Only a standard
 *  booster box is judged by its pack count: a display, a bundle, an elite trainer box or a box whose own name carries
 *  a count is taken as named (a 12-pack collector display or an 18-pack jumpstart display is a real product). */
export function wrongProductReason(title: string, url: string, productName: string | undefined, nativeLanguage = false): string | null {
  const words = listingWords(title, url);
  const name = (productName ?? "").toLowerCase();
  if (!name) return null;
  // A product of a non-English line (Pokémon Japan) IS the Japanese box: its language is never judged here.
  if (!nativeLanguage && (OTHER_LANGUAGE.test(title) || (!SAYS_ENGLISH.test(title) && OTHER_LANGUAGE.test(words)) || otherEdition(title, words, name))) return "other-language";
  if (/\bhalf\b/.test(words) && !/\bhalf\b/.test(name)) return "half-box";
  // "sinanju-lr-starter-deck-03-zeons-rush-single-card" (US$32 on the deck's page, 2026-12-23).
  if (/\bsingle[ -]card\b/.test(words) && !/\bsingle[ -]card\b/.test(name)) return "single-card";
  if (!/\bbooster box\b/.test(name) || /\b(display|trainer|bundle|case|tin|collection|deck|jumpstart|starter)\b/.test(name)) return null;
  const listed = countsIn(words);
  if (!listed.size) return null;
  const named = countsIn(name);
  for (const n of listed) {
    if (named.size) {
      if (!named.has(n)) return `pack-count-${n}`;
    } else if (PART_COUNTS.has(n) && /pok[eé]mon/.test(words)) return `part-box-${n}`;
  }
  return null;
}
