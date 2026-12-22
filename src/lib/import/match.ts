// Matches a store's product title to a catalogue product. Pure (no I/O), so
// tests/match.test.ts can pin it against real store titles.
//
// The rule that matters most is the same one Rift Compare learned the hard way:
// a WRONG match is worse than no match. A wrong match puts a $3 common's price
// on a $300 Enchanted card's page with a buy button on it. So every match needs
// the card number AND the name, and a tie between two products is no match.
import type { Product, SetInfo } from "@/lib/site-types";
import { tokens } from "@/lib/slug";
import { sealedTypeOf } from "./tcgcsv";

const STOP = new Set([
  "the", "a", "of", "and", "disney", "lorcana", "tcg", "card", "game", "gundam", "single", "singles",
  "english", "en", "nm", "near", "mint", "foil", "holo", "holofoil", "cold", "normal", "non",
  "booster", "set", "chapter", "yu", "gi", "oh", "yugioh", "konami", "cyberpunk",
]);

// Words that mark a variant printing on the product name itself. A title that
// lacks the product's marker (or carries one the product lacks) is a different
// product — "Elsa (Enchanted)" vs "Elsa", "Gundam (LR+)" vs "Gundam".
const VARIANT_MARKERS = [
  "enchanted", "iconic", "epic", "promo", "alternate", "alt", "parallel", "lr+", "lr++", "r+", "u+",
  "c+", "c++", "oversized", "jumbo", "serialized", "signature", "showcase",
];

export interface MatchIndex {
  byNumber: Map<string, Product[]>;
  /** "setId|n" → products, for titles that give "(0017)" and name the set elsewhere. */
  bySetNumber: Map<string, Product[]>;
  /** "setId|full normalised name" → products, for titles with no number at all. */
  bySetName: Map<string, Product[]>;
  /** set code ("13", "Q1") and name initials ("TFC") → set ids */
  setByCode: Map<string, number[]>;
  sealed: Product[];
  setName: Map<number, string[]>;
  /** set id → the set's name as written (code taken off under stripSetCodes), for kindAgrees. */
  setTitle?: Map<number, string>;
  style: NumberStyle;
  /** Every rarity in the catalogue plus aliases, longest first (rarityMustAgree only). */
  rarities: { name: string; re: RegExp }[] | null;
  /** SITE.setEditions, or null when the game has none. */
  editions: SetEdition[] | null;
  /** set id → the edition word its name carries ("beta"), or null. */
  setEdition: Map<number, string | null>;
  /** IndexOptions.numberedSets, when the index read them. */
  numberedSets?: readonly string[];
  /** Under numberedSets, set id → the set's name words with its number kept ("starter deck 2 vegeta"), for codesAgree:
   *  "Vegeta", deck 2's name once its number is off, is every word of deck 8's "Vegeta (Mini) Super Saiyan 3". */
  codeSetName?: Map<number, string[]>;
}

/** A game that prints one set in several editions with the same card and
 *  product names (Cyberpunk TCG's "Welcome to Night City - Beta" and
 *  "- Retail"). The edition word is taken out of the set's and the sealed
 *  product's names for matching, and a title must be read as the product's
 *  own edition: it names the word, or matches `implied` ("36 packs" is the
 *  Beta box), or names none and the product's edition is the `default` one.
 *  A title that points at two editions matches neither. */
export interface SetEdition {
  word: string;
  implied?: RegExp;
  default?: boolean;
}

export type NumberStyle = "fraction" | "code" | "ygo" | "plain" | "series";

// "series": the "code" numbers ("FB11-084", "BT25-104 SEC") plus series
// numbers, a title code, a print version and the number: "UE24BT/REZ-1-053",
// written "REZ-1-053" by stores, keyed without the set prefix ("REZ-1-053";
// action points "REZ-1-AP05"). The version stays in the key: "-1-" and "-2-"
// are different sets of one series.
const SERIES_NUM = /(?<![A-Z0-9])([A-Z]{2,4}\d?)-(\d)-(\d{3}|AP\d{2})(?![A-Z0-9])/g;
const CODE_NUM = /\b([A-Z]{1,4}\d{0,2}[A-Z]?)-(\d{2,3}[A-Z]?)\b/g;

// Yu-Gi-Oh! numbers: set code, an optional language, the number —
// "LOB-EN005", "RA01-EN008", "YGLD-ENA01", old "LOB-005" and European
// "LOB-E005". The language stays in the key: an "EN" card and an "E" or
// unmarked one are different printings, and any other language ("LOB-DE005",
// "RA01-AE008") never produces a key, so it can never match.
const YGO_NUM = /(?<![A-Z0-9])((?=[A-Z0-9]*[A-Z])[A-Z0-9]{2,5})-(EN|E)?([A-Z]?)(\d{2,3})(?![A-Z0-9])/g;
const ygoKey = (m: RegExpMatchArray) => `${m[1]}-${m[2] ?? ""}${m[3]}${m[4].padStart(3, "0")}`;

// Plain numbers (Cyberpunk TCG): "001" in the Retail print, "B001" in the
// Beta one, with no set code or total. The letter stays in the key; three
// digits only, so "24 packs", "ST01" and years never read as a number.
const PLAIN_NUM = /(?<![A-Z0-9/])([A-Z]?)(\d{3})(?![A-Z0-9/])/g;

export function numberKey(n: string, style: NumberStyle): string | null {
  if (style === "plain") {
    const m = n.trim().toUpperCase().match(/^([A-Z]?)(\d{1,3})$/);
    return m ? `${m[1]}${m[2].padStart(3, "0")}` : null;
  }
  if (style === "ygo") {
    const m = [...n.toUpperCase().matchAll(YGO_NUM)][0];
    return m ? ygoKey(m) : null;
  }
  if (style === "series") {
    const u = n.toUpperCase();
    const s = [...u.matchAll(SERIES_NUM)][0];
    if (s) return `${s[1]}-${s[2]}-${s[3]}`;
    const c = [...u.matchAll(CODE_NUM)][0];
    return c ? `${c[1]}-${c[2].padStart(3, "0")}` : null;
  }
  if (style === "code") {
    const m = n.toUpperCase().match(/\b([A-Z]{1,4}\d{0,2}[A-Z]?)-(\d{2,3}[A-Z]?)\b/);
    return m ? `${m[1]}-${m[2].padStart(3, "0")}` : null;
  }
  const m = n.match(/(\d{1,3})[a-z]?\s*\/\s*(P?\d{1,3})/i);
  if (m) return `${parseInt(m[1], 10)}/${m[2].toUpperCase().replace(/^0+/, "")}`;
  return null;
}

/** Every number-looking token in a store title. */
export function numbersInTitle(title: string, style: NumberStyle): string[] {
  const out = new Set<string>();
  if (style === "plain") {
    for (const m of title.toUpperCase().matchAll(PLAIN_NUM)) out.add(`${m[1]}${m[2]}`);
  } else if (style === "ygo") {
    for (const m of title.toUpperCase().matchAll(YGO_NUM)) out.add(ygoKey(m));
  } else if (style === "series") {
    const u = title.toUpperCase();
    for (const m of u.matchAll(SERIES_NUM)) out.add(`${m[1]}-${m[2]}-${m[3]}`);
    for (const m of u.matchAll(CODE_NUM)) out.add(`${m[1]}-${m[2].padStart(3, "0")}`);
  } else if (style === "code") {
    for (const m of title.toUpperCase().matchAll(/\b([A-Z]{1,4}\d{0,2}[A-Z]?)-(\d{2,3}[A-Z]?)\b/g))
      out.add(`${m[1]}-${m[2].padStart(3, "0")}`);
  } else {
    for (const m of title.matchAll(/(\d{1,3})[a-z]?\s*\/+\s*(P?\d{1,3}|[A-Z]{1,3}\d{0,3})(?![A-Za-z])/gi))
      out.add(`${parseInt(m[1], 10)}/${m[2].toUpperCase().replace(/^0+/, "")}`);
  }
  return [...out];
}

function baseName(name: string): string[] {
  const all = tokens(name.replace(/\([^)]*\)/g, " ").replace(/\[[^\]]*\]/g, " "));
  const kept = all.filter((t) => !STOP.has(t));
  // "Gundam" alone is a real card name: never let the stop list empty it.
  return kept.length ? kept : all;
}

function markers(s: string): Set<string> {
  const lower = s.toLowerCase();
  const out = new Set<string>();
  for (const m of VARIANT_MARKERS) {
    const re = m.includes("+")
      ? new RegExp(`(^|[^a-z+])${m.replace(/\+/g, "\\+")}(?!\\+)`)
      : new RegExp(`\\b${m}\\b`);
    if (re.test(lower)) out.add(m);
  }
  return out;
}

const GENERIC_ALT = ["parallel", "alt", "alternate"];

/** Do the title's variant words describe this product's variant? A generic
 *  "parallel" / "alt art" in the title stands for whichever "+" rarity the
 *  product carries (Gundam's LR+, R+…). */
export function markersAgree(productName: string, rarity: string | null, title: string): boolean {
  const pm = markers(productName);
  const tm = markers(title);
  const rarityWord = (rarity ?? "").toLowerCase();
  const generic = GENERIC_ALT.some((g) => tm.has(g));
  for (const g of GENERIC_ALT) tm.delete(g);
  const productPlus = [...pm].filter((m) => m.includes("+"));
  const productAlt = GENERIC_ALT.some((g) => pm.has(g));
  for (const g of GENERIC_ALT) pm.delete(g);
  if (generic) {
    if (!productPlus.length && !productAlt) return false;
    if (![...tm].some((m) => m.includes("+"))) for (const m of productPlus) tm.add(m);
  } else if (productAlt) {
    return false;
  }
  for (const m of pm) if (!tm.has(m)) return false;
  for (const m of tm) if (!pm.has(m) && m !== rarityWord && !rarityWord.split(" ").includes(m)) return false;
  return true;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Rarity names (and aliases) as whole-phrase patterns, longest first, so
 *  "Quarter Century Secret Rare" wins over "Secret Rare" and "Rare". Full
 *  names and multi-word aliases match in any case; one-word aliases ("QCSR",
 *  "UR") only as written. */
export function rarityPatterns(names: string[], aliases: Record<string, string[]> = {}): { name: string; re: RegExp }[] {
  const out: { name: string; text: string; re: RegExp }[] = [];
  for (const n of new Set(names)) out.push({ name: n, text: n, re: new RegExp(`(^|[^A-Za-z0-9])${esc(n)}(?![A-Za-z0-9])`, "i") });
  for (const [n, list] of Object.entries(aliases))
    for (const a of list) out.push({ name: n, text: a, re: new RegExp(`(^|[^A-Za-z0-9])${esc(a)}(?![A-Za-z0-9])`, /\s/.test(a) ? "i" : "") });
  return out.sort((a, b) => b.text.length - a.text.length).map(({ name, re }) => ({ name, re }));
}

/** The rarity a title names, with the card's own name taken out first (so
 *  "Rare Metal Dragon" names no rarity), or null. */
export function rarityInTitle(title: string, productName: string, rarities: { name: string; re: RegExp }[]): string | null {
  let t = ` ${title} `;
  const base = productName.replace(/\([^)]*\)/g, " ").trim();
  if (base) t = t.replace(new RegExp(esc(base), "ig"), " ");
  for (const r of rarities) if (r.re.test(t)) return r.name;
  return null;
}

/** For rarityMustAgree games: a title that names a rarity must name this one. */
export function rarityAgrees(p: Product, title: string, rarities: { name: string; re: RegExp }[] | null): boolean {
  if (!rarities || !p.rarity) return true;
  const named = rarityInTitle(title, p.name, rarities);
  return named == null || named.toLowerCase() === p.rarity.toLowerCase();
}

export interface IndexOptions {
  rarityMustAgree?: boolean;
  rarityAliases?: Record<string, string[]>;
  setEditions?: SetEdition[];
  /** Read a set named "ME06: Delta Reign" as "Delta Reign", its "ME06" kept as one more code of the set. TCGplayer
   *  puts the release code in front of a third of its set names, and a title rarely spells it, so with the code a
   *  word of the set name every title needs, those sets could never match. Off by default (the Amazon matcher sets
   *  it, lib/import/amazon-match.ts). */
  stripSetCodes?: boolean;
  /** Under stripSetCodes, the game's numbered set phrases (GameLine.numberedSets): "Booster Set 4: Endless Wars" is
   *  read as "Endless Wars", its "Booster Set 4" kept as a code a title names only by spelling it. Off by default. */
  numberedSets?: readonly string[];
  /** Under stripSetCodes, the game's set series names (GameLine.seriesSets): "Divine Champions: Snowshade" is read as
   *  "Snowshade". The series is left out of the words a title needs, never kept as a code. Off by default. */
  seriesSets?: readonly string[];
}

// A release code in front of a set name: "ME06: ", "SWSH10: ", "DZ-BT16: ", "SV: ", "MEZ: ". A word with a digit, or a
// short all-capital one; "Commander: ", "Tarkir: " and "CookieRun: " are names, not codes.
const SET_CODE_PREFIX = /^([A-Za-z0-9]+(?:-[A-Za-z0-9]+)*):\s+(?=\S)/;
/** A numbered set phrase ("Booster Set") as a regex source: words joined by any space. */
const phraseSource = (phrase: string) =>
  phrase.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
/** The code a numbered set phrase keeps: "BOOSTER SET 4". */
const numberedCode = (phrase: string, n: string) => `${phrase.trim().split(/\s+/).join(" ").toUpperCase()} ${Number(n)}`;

/** A set name without its release-code prefix, and the code ("" when it has none). `numbered` are a game's own
 *  numbered set phrases (GameLine.numberedSets, "Booster Set"): "Booster Set 4: Endless Wars" is read as "Endless
 *  Wars", its code "BOOSTER SET 4". */
export function splitSetCode(name: string, numbered: readonly string[] = [], series: readonly string[] = []): { name: string; code: string } {
  for (const ph of series) {
    const m = name.match(new RegExp(`^${phraseSource(ph)}:\\s+(?=\\S)`, "i"));
    if (m) return splitSetCode(name.slice(m[0].length), numbered);
  }
  for (const ph of numbered) {
    // "Starter Deck Assortment 1" is all phrase and number: no name words left, the code alone.
    const n = name.match(new RegExp(`^${phraseSource(ph)}\\s+0*(\\d{1,2})(?::\\s+(?=\\S)|\\s*$)`, "i"));
    if (n) return { name: name.slice(n[0].length), code: numberedCode(ph, n[1]) };
  }
  const m = name.match(SET_CODE_PREFIX);
  if (!m || !(/\d/.test(m[1]) || /^[A-Z]{2,5}$/.test(m[1]))) return { name, code: "" };
  return { name: name.slice(m[0].length), code: m[1] };
}

/** The edition a title points at: a word, null (none, and no default), or
 *  false when it points at more than one. */
export function titleEdition(title: string, editions: SetEdition[]): string | null | false {
  const have = new Set(tokens(title));
  const named = editions.filter((e) => have.has(e.word) || e.implied?.test(title)).map((e) => e.word);
  if (named.length > 1) return false;
  if (named.length === 1) return named[0];
  return editions.find((e) => e.default)?.word ?? null;
}

/** Is this product in the edition the title points at? Products of a set
 *  with no edition word always are. */
export function editionAgrees(p: Product, title: string, idx: MatchIndex): boolean {
  if (!idx.editions) return true;
  const own = idx.setEdition.get(p.setId) ?? null;
  if (own == null) return true;
  return titleEdition(title, idx.editions) === own;
}

export function buildIndex(products: Product[], setList: SetInfo[], style: NumberStyle, opts: IndexOptions = {}): MatchIndex {
  const prefixes = new Map<number, string>();
  const sets = opts.stripSetCodes
    ? setList.map((s) => {
        const { name, code } = splitSetCode(s.name, opts.numberedSets, opts.seriesSets);
        if (code) prefixes.set(s.id, code);
        return { ...s, name };
      })
    : setList;
  const byNumber = new Map<string, Product[]>();
  const bySetNumber = new Map<string, Product[]>();
  const bySetName = new Map<string, Product[]>();
  const sealed: Product[] = [];
  for (const p of products) {
    if (p.kind === "sealed") {
      sealed.push(p);
      continue;
    }
    const nk = `${p.setId}|${tokens(p.name).join(" ")}`;
    if (!bySetName.has(nk)) bySetName.set(nk, []);
    bySetName.get(nk)!.push(p);
    const k = p.number ? numberKey(p.number, style) : null;
    if (!k) continue;
    if (!byNumber.has(k)) byNumber.set(k, []);
    byNumber.get(k)!.push(p);
    const bare = parseInt(k, 10);
    if (style === "fraction" && bare) {
      const sk = `${p.setId}|${bare}`;
      if (!bySetNumber.has(sk)) bySetNumber.set(sk, []);
      bySetNumber.get(sk)!.push(p);
    }
  }
  const editions = opts.setEditions?.length ? opts.setEditions : null;
  const editionWords = new Set((editions ?? []).map((e) => e.word));
  const setEdition = new Map<number, string | null>(
    sets.map((s) => [s.id, tokens(s.name).find((t) => editionWords.has(t)) ?? null]),
  );
  const setName = new Map(sets.map((s) => [s.id, tokens(s.name).filter((t) => !STOP.has(t) && !editionWords.has(t))]));
  const setByCode = new Map<string, number[]>();
  const addCode = (c: string, id: number) => {
    const k = c.toUpperCase();
    if (!k) return;
    if (!setByCode.has(k)) setByCode.set(k, []);
    if (!setByCode.get(k)!.includes(id)) setByCode.get(k)!.push(id);
  };
  for (const st of sets) {
    addCode(st.code, st.id);
    const prefix = prefixes.get(st.id) ?? "";
    addCode(prefix, st.id);
    addCode(prefix.replace(/-/g, ""), st.id);
    const words = st.name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    if (words.length >= 2) addCode(words.map((w) => w[0]).join(""), st.id);
  }
  const rarities = opts.rarityMustAgree
    ? rarityPatterns(products.map((p) => p.rarity).filter((r): r is string => !!r), opts.rarityAliases)
    : null;
  const setTitle = new Map(sets.map((s) => [s.id, s.name]));
  const numberedSets = opts.stripSetCodes && opts.numberedSets?.length ? opts.numberedSets : undefined;
  const codeSetName = numberedSets
    ? new Map(setList.map((s) => [s.id, tokens(s.name).filter((t) => !STOP.has(t) && !editionWords.has(t))]))
    : undefined;
  return { byNumber, bySetNumber, bySetName, setByCode, sealed, setName, setTitle, style, rarities, editions, setEdition, ...(numberedSets ? { numberedSets, codeSetName } : {}) };
}

/** A set name word a title has, its plural met by the singular: shops write "Mortal Ambition Starter Deck - Jin" and
 *  "Distorted Reflection Booster Box" for TCGplayer's sets "Mortal Ambition Starter Decks" and "Distorted Reflections"
 *  (2026-11-28). Only set name words; a product's own name words stay exact. */
const COUNT_NOUNS = new Set(["deck", "pack", "box", "bundle", "display", "case", "tin", "kit", "blister", "booster", "collection", "sleeve"]);

export function hasWord(have: ReadonlySet<string>, w: string): boolean {
  return have.has(w) || (w.length > 4 && w.endsWith("s") && !w.endsWith("ss") && have.has(w.slice(0, -1)));
}

function overlap(need: string[], have: Set<string>): number {
  if (!need.length) return 0;
  return need.filter((t) => have.has(t)).length / need.length;
}

export interface MatchResult {
  product: Product;
  score: number;
}

// Non-English product. The catalogue (TCGplayer) is English; a Japanese box
// at a third of the price on an English box's page is the classic bad match.
// "JPN" was missing until 2026-11-08 (Gundam Compare: a store's "... [GD06]
// JPN" box at a third of the price sat on the English box's page). Japanese,
// Chinese and Korean script count too.
const FOREIGN = /\b(non[- ]english|japanese|japan|jpn|jap|jp|chinese|simplified|traditional|chn|french|fran[cç]ais|german|deutsch|italian|italiano|spanish|espa[nñ]ol|korean|kor|portuguese|thai|indonesian)\b/i;
// "(DE)" and "[FR]" sat inside FOREIGN's \b…\b until 2026-11-29, where a bracket after a space never matched:
// "Booster Box (DE)" read as English. A bracketed language tag is read on its own; "(EN/DE)" is two languages. "(ITA)" and its like
// since 2026-12-22 ("Bright Lights - Display da 24 Buste (ITA)" was Europe's cheapest box). Never "[FRA]" or "[POR]", which are Magic's
// Reality Fracture and Pokemon's Perfect Order.
const FOREIGN_TAG = /[([](fr|de|it|es|pt|jp|cn|kr|ita|esp|deu|ger)[)\]]/i;
// The same languages named in a European shop's own language (2026-11-26, Haiku trial: "Japans", "japonais" and
// "Japanisch" boxes got past the English words). No catalogue name contains one of them.
const FOREIGN_NAMED = /\b(japanse?|japansk\w*|japon(?:ais|aise|ês|es|és|esa)|japanisch\w*|giapponese|japón|koreanisch\w*|koreaans\w*|koreansk\w*|cor[eé]en(?:ne)?|corean[oa]|chinois(?:e)?|chinesisch\w*|chinees|kinesisk\w*|cinese|chino)\b/i;
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
// A language code that ENDS a shop's title, in capitals, after a dash or bare (2026-12-22, each read on the shop's own page): "Armory Deck:
// Boltyn - ITA", "Flesh and Blood - Deck Chapitre 1 - Kayo - FR", "Riftbound Origins - display 24 boosters - FR JCC" (JCC is French for TCG),
// "... Twin Suns Deck DE". A title that says English as well ("EN / DE") is two languages, and a bare "IT" is a word ("CAN YOU MAKE IT").
const FOREIGN_END = /\s(?:[-–—|/]\s*)?(?:FR|VF|DE|DEU|GER|ITA|ES|ESP|PT|JP|JPN|CN|CHS|CHT|KR)(?:\s+(?:JCC|TCG|TCC|GCC))?\s*$|\s[-–—|]\s*IT\s*$/;
const ENGLISH_TOO = /\bENG?\b|(?<![Nn][Oo][Nn][- ])\b(?:[Ee]nglish|ENGLISH|[Ee]nglisch|[Aa]nglais|[Ii]nglese|[Ii]ngl[eé]s|[Ee]ngels)\b/;
/** The title says English, alone or beside another language: it outranks everything else the listing says about its language. */
export const saysEnglish = (title: string): boolean => ENGLISH_TOO.test(title);
const endsForeign = (title: string) => FOREIGN_END.test(title) && !saysEnglish(title);
export const isForeign = (title: string) =>
  FOREIGN.test(title) || FOREIGN_TAG.test(title) || FOREIGN_NAMED.test(title) || CJK.test(title) || endsForeign(title);

// The language names shops print beside a product, accents folded ("Française", "JAPONÉS", "Deutsche"). "china" is not one: a figure is
// "made in China".
const FOREIGN_NAMES = [
  "francaise?s?|french|franzosisch\\w*|frances[ae]?|frans(?:e)?",
  "deutsch\\w*|german|allemande?s?|tedesc[oa]|aleman[ae]?|alemao?|duits(?:e)?",
  "italien(?:ne)?s?|italian[oa]?|italienisch\\w*|italiaans(?:e)?",
  "espagnole?s?|espanola?|castellano|spanish|spanisch\\w*|spagnol[oa]|spaans(?:e)?",
  "portugaise?s?|portugues[ae]?|portuguese|portugiesisch\\w*|portoghese|portugees",
  "japonaise?s?|japanese|japanisch\\w*|giapponese|japones[ae]?|japans(?:e)?",
  "chinoise?s?|chinese|chinesisch\\w*|cinese|chino|chinees",
  "coreen(?:ne)?s?|korean|koreanisch\\w*|corean[oa]|koreaans",
].join("|");
const FOREIGN_NAME = new RegExp(`^(?:(?:simplified|traditional) )?(?:${FOREIGN_NAMES})(?![a-z])`);
const ENGLISH_NAME = /^eng?(?![a-z])|(?<![a-z])(?:english|englisch\w*|anglaise?s?|ingles[ae]?|engels\w*)(?![a-z])/;
const LANGUAGE_LABEL = /(?<![a-z])(?:langues?|languages?|(?:produkt)?sprachen?|lingua|idiomas?|taal)\s?: ?([^:]{2,40})/g;
const folded = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

/** A shop's own words for a print's language (an option's value): a foreign one, English, or neither. */
export function languageSaid(words: string): "foreign" | "english" | null {
  const w = folded(words);
  return ENGLISH_NAME.test(w) ? "english" : FOREIGN_NAME.test(w) ? "foreign" : null;
}

/**
 * The print's language as the shop's own page states it in a label ("Langue : Française", "Sprache: Deutsch"). A label that names English
 * beside another language is no refusal, and neither is a language word anywhere but in a label. Pure.
 */
export function foreignByLabel(bodyHtml: string | null | undefined): boolean {
  if (!bodyHtml) return false;
  const text = folded(
    bodyHtml
      .replace(/<[^>]*>/g, " ")
      .replace(/&([a-z])(?:acute|grave|circ|cedil|uml|tilde);/gi, "$1")
      .replace(/&nbsp;|&#160;|\u00a0/gi, " "),
  );
  const said = [...text.matchAll(LANGUAGE_LABEL)].map((m) => m[1].trim());
  return said.some((v) => FOREIGN_NAME.test(v)) && !said.some((v) => ENGLISH_NAME.test(v));
}

// A single card's own code in a title: "(ST02-002)", "OP09-118", "BT25-104", "(MPW088)", "LOB-EN001",
// "UE01BT/BLC-1-001". The catalogue here is sealed only and no sealed name carries one (checked 2026-11-26), so a title
// that does is a single from a starter deck or a promo pack, never the product. Set codes stay readable: "OP-09",
// "OP09", "[ST-02]", "UE25BT" and "SV10" are not card codes.
const CARD_CODE = /\b[A-Z]{1,4}\d{1,2}[A-Z]?-\d{3}[A-Z]?\b|[(\[][A-Z]{2,4}\d{3}[)\]]|\b[A-Z0-9]{3,4}-EN\d{3}\b|\b[A-Z]{2,4}-\d{1,2}-\d{3}\b/i;
export const namesCardCode = (title: string) => CARD_CODE.test(title);
/** The listing's handle as the shop wrote it, hyphens kept ("monkey-d-luffy-st02-002"), for the card-code test. */
export const rawHandleOf = (url: string) => {
  const m = url.match(/\/products\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : "";
};

/** The listing's own URL slug ("...-gd06-jpn"): a store that keeps the
 *  language only in the handle is still a foreign product. Read for the
 *  language only, never for the set: stores duplicate a listing and retitle
 *  it, so "freedom-ascension-booster-box-gd05-copy" can be a real GD06 box. */
export const handleOf = (url: string) => {
  const m = url.match(/\/products\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]).replace(/-/g, " ") : "";
};

// A store listing for a used, damaged or graded copy is not the card's
// near-mint price ("... - Used Super Rare card", "... PSA 9").
const UNFIT = /\b(used|damaged|heavily played|poor condition|psa\s?\d|bgs\s?\d|cgc\s?\d|beckett|graded|slab(bed)?)\b/i;
export const isUnfitListing = (title: string) => UNFIT.test(title);

// Multiples: "(Pair)", "Bundle of 2", "Set of 4", "x2". A title and a product
// must agree on whether they are a multiple.
const MULTI = /\b(pair|bundle of \d+|set of \d+|\d+\s*x|x\s*\d+|\d+[- ]pack bundle|lot of)\b/i;
export const isMulti = (s: string) => MULTI.test(s.replace(/\b\d+\s*packs?\)/i, ""));

/** Titles that give the card's number in the set but not "n/total":
 *    "99 Puppies (3-024)"            set code - number
 *    "Ariel - On Human Legs [TFC-1]" set initials - number
 *    "1TFC-059, L, Ursula" / "[14HPC-132]"  code + initials - number
 *    "Elsa - The Fifth Spirit (48)"  bare number; the set comes from the
 *                                    tags / product type (its name or code)
 *  The name check in matchCard still has to pass. */
function fractionFallback(title: string, context: string, idx: MatchIndex): Product[] {
  const out: Product[] = [];
  const add = (setIds: number[] | undefined, n: number) => {
    for (const id of setIds ?? []) for (const p of idx.bySetNumber.get(`${id}|${n}`) ?? []) if (!out.includes(p)) out.push(p);
  };
  const coded = title.match(/(?:^|[\s(\[])(\d{1,2})?([A-Z]{2,5})?-(\d{1,3})(?=[\s)\],]|$)/);
  if (coded && (coded[1] || coded[2])) {
    const n = parseInt(coded[3], 10);
    if (coded[1]) add(idx.setByCode.get(coded[1]), n);
    if (!out.length && coded[2]) add(idx.setByCode.get(coded[2]), n);
    if (out.length) return out;
  }
  const bare = title.match(/\((\d{1,4})\)|#(\d{1,4})\b/);
  const n = bare ? parseInt(bare[1] ?? bare[2], 10) : 0;
  if (!n) return out;
  const ctxText = `${title} ${context}`;
  const ctx = new Set(tokens(ctxText));
  for (const [setId, setTokens] of idx.setName)
    if (setTokens.length && setTokens.every((t) => ctx.has(t))) add([setId], n);
  if (!out.length) {
    // A tag that is exactly a set code ("12"), as some stores tag the set.
    for (const tag of context.split(/\s{2,}|,|\|/).map((t) => t.trim())) add(idx.setByCode.get(tag.toUpperCase()), n);
    for (const t of context.split(/\s+/)) if (/^(\d{1,2}|Q\d)$/i.test(t)) add(idx.setByCode.get(t.toUpperCase()), n);
  }
  return out;
}

/** `context` is extra text that may name the set (Shopify product_type / tags). */
export function matchCard(title: string, idx: MatchIndex, context = ""): MatchResult | null {
  if (isForeign(title)) return null;
  const have = new Set(tokens(title));
  const scored: MatchResult[] = [];
  let candidates = [...new Set(numbersInTitle(title, idx.style).flatMap((n) => idx.byNumber.get(n) ?? []))];
  if (!candidates.length && idx.style === "fraction") candidates = fractionFallback(title, context, idx);
  if (!candidates.length && !numbersInTitle(title, idx.style).length) {
    // No number anywhere: only an EXACT full-name match inside a set the
    // tags / product type name, and only when exactly one product fits.
    const ctx = new Set(tokens(context));
    const want = tokens(title).join(" ");
    const hits: Product[] = [];
    for (const [setId, setTokens] of idx.setName)
      if (setTokens.length && setTokens.every((t) => ctx.has(t))) hits.push(...(idx.bySetName.get(`${setId}|${want}`) ?? []));
    const fit = hits.filter((p) => editionAgrees(p, title, idx));
    return fit.length === 1 ? { product: fit[0], score: 1 } : null;
  }
  {
    for (const p of candidates) {
      const nameScore = overlap(baseName(p.name), have);
      if (nameScore < 0.6) continue;
      if (!markersAgree(p.name, p.rarity, title)) continue;
      if (!rarityAgrees(p, title, idx.rarities)) continue;
      if (!editionAgrees(p, title, idx)) continue;
      const setScore = overlap(idx.setName.get(p.setId) ?? [], have);
      scored.push({ product: p, score: nameScore + 0.5 * setScore });
    }
  }
  if (!scored.length) return null;
  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 1 && Math.abs(scored[0].score - scored[1].score) < 0.01) return null;
  return scored[0];
}

// Set codes a sealed title names ("[GD06]", "GD-05", "eb01"), as set ids.
// Only codes shaped like a release code (letters + two digits) that the
// catalogue knows; a bare number is never read as a set.
const TITLE_CODE = /(?<![A-Za-z0-9])([A-Za-z]{2,4})[\s-]?(\d{2})(?![A-Za-z0-9])/g;
export function setCodesInTitle(title: string, idx: MatchIndex): Set<number> {
  const out = new Set<number>();
  for (const m of title.matchAll(TITLE_CODE)) {
    const code = `${m[1]}${m[2]}`.toUpperCase();
    if (!/^[A-Z]{2,4}\d{2}$/.test(code)) continue;
    for (const id of idx.setByCode.get(code) ?? []) out.add(id);
  }
  // A release code the catalogue knows from a set name's prefix ("UE25BT", "DZ-LBT02", "ECP01"), spelled whole: the
  // shape above stops at "UE25" when letters follow. Only codes the index holds, with a letter and a digit; it can only
  // add codes, so a title naming another set's code is refused, never taken.
  for (const m of title.matchAll(/(?<![A-Za-z0-9-])[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*(?![A-Za-z0-9-])/g)) {
    const w = m[0].toUpperCase();
    if (!/\d/.test(w) || !/[A-Z]/.test(w)) continue;
    for (const k of new Set([w, w.replace(/-/g, "")])) for (const id of idx.setByCode.get(k) ?? []) out.add(id);
  }
  // A numbered set named in words ("Booster Set 3", "Booster Set 03", "Booster Set #3", "Booster Set No. 3"): the code
  // splitSetCode kept for it. Any number a title gives counts, so a title naming another set's number is refused, and one
  // naming a number the catalogue has no set for gets an id no product has (-1): the set's number was a word every such
  // title needed before the phrase was read as a code, and it still refuses as it did then.
  for (const ph of idx.numberedSets ?? [])
    for (const m of title.matchAll(new RegExp(`(?<![A-Za-z0-9])${phraseSource(ph)}\\s*(?:#|no\\.?|:)?\\s*(\\d{1,3})(?![0-9])(?!\\s*-?\\s*(?:packs?|pk|pcs|ct|count|x|decks?|box(?:es)?)\\b)`, "gi"))) {
      const ids = idx.setByCode.get(numberedCode(ph, m[1])) ?? [];
      for (const id of ids) out.add(id);
      if (!ids.length) out.add(-1);
    }
  return out;
}

/** A title that names a set code must name the product's own set, or a set
 *  whose name the product's set carries (the GD05 code on "Deck Build Box
 *  Freedom Ascension", SC01). "Stardust Trails Booster Box [GD05]" is no match. */
function codesAgree(p: Product, codes: Set<number>, idx: MatchIndex): boolean {
  if (!codes.size || codes.has(p.setId)) return true;
  const names = idx.codeSetName ?? idx.setName;
  const own = new Set(names.get(p.setId) ?? []);
  for (const id of codes) {
    const t = names.get(id) ?? [];
    if (t.length && t.every((w) => own.has(w))) return true;
  }
  return false;
}

// Kinds of product a title can be that the product types (sealedTypeOf) do not tell apart (first written for the Amazon
// matcher, 2026-11-14). A title that says one and a product name that does not are two products: an "Inuyasha - Release
// Event Pack" is not the Inuyasha booster pack, a "3rd Anniversary Tournament 3 Brothers Pack" is not the set's pack, an
// "Advance Deck Display Case" is not the booster box case. Since 2026-11-27 every store and crawl title is held to it
// too (matchSealed), so such a title finds its own product or nothing; it only refuses. DECISIONS.md 2026-11-27.
const OTHER_KIND = [
  "double pack", "release event", "welcome", "event pack", "tournament pack", "anniversary tournament", "promo pack",
  "advance deck", "secret lair",
  "sleeved", "blister", "checklane", "empty", "mystery", "repack", "repacked", "custom", "proxy", "opened",
].map((k) => kindWords(k));
// Words folded so one spelling of a kind is every spelling ("Advanced Deck", the set's word, is TCGplayer's "Advance Deck").
function kindWords(s: string): string[] {
  return tokens(s.replace(/ß/g, "ss").replace(/ẞ/g, "SS")).map((t) => (t === "advanced" ? "advance" : t));
}
/** The phrase's words side by side and in order ("promo pack", never "Booster Box (24 Pack) + Promo"). */
function hasPhrase(words: string[], phrase: string[]): boolean {
  for (let i = 0; i + phrase.length <= words.length; i++) if (phrase.every((w, j) => words[i + j] === w)) return true;
  return false;
}
/** A title that names one of these kinds is only a product whose name, or its set's name, names it too. */
export function kindAgrees(title: string, productName: string, setName = ""): boolean {
  const t = kindWords(title);
  const n = kindWords(productName);
  const s = kindWords(setName);
  if (!OTHER_KIND.every((k) => !hasPhrase(t, k) || hasPhrase(n, k) || hasPhrase(s, k))) return false;
  return OWN_KIND.every((k) => !hasPhrase(n, k) || hasPhrase(s, k) || hasPhrase(t, k));
}
// The other way round: a product whose name says one of these is only a title that says it too. Gundam's "Starter Deck:
// Heroic Beginnings Bonus Pack" is a promo TCGplayer types as a starter deck, and with six name words one may be missing
// (matchSealed's 0.8), so "Heroic Beginnings Starter Deck Pack" would land on it (2026-11-28).
const OWN_KIND = ["bonus pack"].map((k) => kindWords(k));

/** European shops name sealed product their own market's way (EU sweep, 2026-11-29, ported from YGO Compare):
 *  "1. Auflage", "1a Edizione", "1.Edition" for 1st Edition; "Display" with no "box" for the booster box; a lone
 *  "Booster" for one pack. Tried ONLY when the title as written matched nothing, so no earlier match moves. The shop's
 *  own edition words count only beside an English marker, and a bare upper-case DE/FR/IT/ES/PT refuses (German and
 *  French shops print their own language's product that way). tests/match.test.ts carries every format. */
export function sealedTitle(title: string): string {
  if (/(?<![A-Za-z])(DE|FR|IT|ES|PT)(?![A-Za-z])/.test(title)) return title;
  const english = /\b(en|eng|english|englisch|inglese|anglais|ingl[eé]s|engels)\b/i.test(title);
  if (!english && /auflage|edizione|édition|edición|\b1\s*\.\s*edition/i.test(title)) return title;
  let t = title;
  if (!/\b1st\b|first\s+edition/i.test(t) && /(?<![\d.])1\s*(?:\.|a|ª|°)?\s*(?:auflage|edizione|edition|édition|edición)\b|\berstauflage\b/i.test(t)) t = `${t} 1st Edition`;
  const type = sealedTypeOf(t);
  if ((type === "Booster Box" || type === "Other") && /\bdisplay\b/i.test(t) && !/\bbox\b|\bcase\b/i.test(t)) t = `${t} Booster Box`;
  else if ((type === "Other" || type === "Booster Pack") && /\bbooster\b/i.test(t) && !/\bpacks?\b|\bboosters\b|\d+\s*x?\s*booster|\bbox\b|bo[iî]te|caja|scatola|\blot\b|\bbattle\b/i.test(t)) t = `${t} Booster Pack`;
  return t;
}

export function matchSealed(title: string, idx: MatchIndex): MatchResult | null {
  const own = matchSealedAs(title, idx);
  if (own || isForeign(title)) return own;
  const spelled = sealedTitle(title);
  return spelled === title ? null : matchSealedAs(spelled, idx);
}

function matchSealedAs(title: string, idx: MatchIndex): MatchResult | null {
  if (isForeign(title)) return null;
  const have = new Set(tokens(title).filter((t) => !STOP.has(t) || t === "booster"));
  const type = sealedTypeOf(title);
  const codes = setCodesInTitle(title, idx);
  const scored: MatchResult[] = [];
  for (const p of idx.sealed) {
    if (sealedTypeOf(p.name) !== type) continue;
    if (!kindAgrees(title, p.name, idx.setTitle?.get(p.setId))) continue;
    if (!editionAgrees(p, title, idx)) continue;
    if (isMulti(p.name) !== isMulti(title)) continue;
    // "Pack Bundle Magnificent Maestros" is several packs, not one.
    if (/\bbundle\b/i.test(title) && !/\bbundle\b/i.test(p.name)) continue;
    const setTokens = idx.setName.get(p.setId) ?? [];
    if (setTokens.length && !setTokens.every((t) => hasWord(have, t))) continue;
    if (!codesAgree(p, codes, idx)) continue;
    const own = idx.editions ? idx.setEdition.get(p.setId) : null;
    const need = tokens(p.name).filter((t) => !STOP.has(t) && t !== own);
    // The other way round, a product name word whose plural is a word of its set: TCGplayer's "Distorted Reflection
    // Alter Edition Booster Box" in the set "Distorted Reflections Alter Edition" is met by a title saying "Reflections".
    // Never a word that counts ("decks", "packs", "boxes" are several), and short words stay exact as in hasWord.
    const plural = need.filter((t) => t.length > 4 && !COUNT_NOUNS.has(t) && !have.has(t) && have.has(`${t}s`) && setTokens.includes(`${t}s`));
    const s = overlap(need, plural.length ? new Set([...have, ...plural]) : have);
    // Near-complete: "Collector Booster Display" must not take a plain
    // "Booster Display" (one missing word of four is 0.75).
    if (s < (need.length >= 6 ? 0.8 : 0.99)) continue;
    // Penalise title words the product name lacks (e.g. "case", "bundle of 4").
    const extra = [...have].filter((t) => !need.includes(t) && !/^\d+$/.test(t) && !STOP.has(t) && t !== own).length;
    scored.push({ product: p, score: s - 0.05 * extra });
  }
  if (!scored.length) return null;
  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 1 && Math.abs(scored[0].score - scored[1].score) < 0.01) return null;
  return scored[0];
}

// TCGplayer's edition printings (Yu-Gi-Oh!). When a product is sold in these,
// the title must say which; an unstated edition stays unknown, never guessed,
// unless the product exists in only one.
const EDITIONS: [string, RegExp][] = [
  ["1st Edition", /\b1st\b|first\s+edition/],
  ["Unlimited", /\bunlimited\b/],
  ["Limited", /\blimited\b/],
];

export const hasEditions = (printings: string[]) => printings.some((p) => EDITIONS.some(([e]) => e === p));

export function editionOf(text: string): string | null {
  const s = text.toLowerCase();
  for (const [name, re] of EDITIONS) if (re.test(s)) return name;
  return null;
}

export function printingOf(title: string, variantTitle = "", printings: string[] = []): string | undefined {
  if (hasEditions(printings)) {
    const named = editionOf(`${variantTitle} ${title}`);
    if (named) return printings.includes(named) ? named : undefined;
    return printings.length === 1 ? printings[0] : undefined;
  }
  const s = `${title} ${variantTitle}`.toLowerCase();
  if (/cold\s*foil/.test(s)) return "Cold Foil";
  if (/non[-\s]?foil/.test(s)) return "Normal";
  if (/\bfoil\b|holo/.test(s)) return "Foil";
  return "Normal";
}

export function isPreorder(title: string, tags: string[] = []): boolean {
  return /pre[-\s]?order|presale|pre[-\s]?sale/i.test(`${title} ${tags.join(" ")}`);
}

// "Card Name [Set Name]" is how TCGplayer-synced stores title a single; a
// starter-deck card ("MT0D12 Flathead [The Heist - Beta Starter Deck]") names
// a sealed product only inside the brackets, so the brackets don't count.
const SEALED_WORD = /booster|display|\bbox\b|\bcase\b|\bpack\b|starter|deck|trove|gift set|collection|bundle|prerelease|\btin\b|\bkit\b/i;

export function looksSealed(title: string, productType = "", style?: NumberStyle): boolean {
  const single = title.match(/^([^[\]]+)\[[^\]]+\]\s*$/);
  if (single && !SEALED_WORD.test(single[1])) return false;
  // A "plain" card number is a single, whatever set it came in:
  // "MT0D12 Flathead [B015 - Uncommon] - The Heist - Beta Starter Deck".
  if (style === "plain" && numbersInTitle(title, "plain").length) return false;
  return /booster|display|\bbox\b|\bcase\b|\bpack\b|starter|deck|trove|gift set|collection|bundle|prerelease|\btin\b/i.test(
    `${title} ${productType}`,
  ) && !numbersInTitle(title, "fraction").length && !numbersInTitle(title, "code").length && !numbersInTitle(title, "ygo").length && !numbersInTitle(title, "series").length;
}
