// Is an eBay listing THIS sealed product, whole and undamaged? (22 Dec 2026)
//
// listingMatches() (ebay.ts) used to count the words of the product's name in the title and stop there: one word in five could
// be missing, and a word too many was never looked at. The eBay row opens every price table and the search asks for the
// cheapest listing first, so whatever slipped through was the first price a visitor read. All 1,153 rows shown on 22 Dec were
// read by eye, and about one in six was another product ("Pitch Black Booster Bundle" at US$38 on the Mega Evolution bundle's
// page, 57.99 in 20 shops), a part of one ("Box Only, No Packs"), or a damaged one ("Missing Foils"). The same count turned
// right listings away, because sellers shorten names ("ETB", a set's code, "Foil" for "Traditional Foil Edition").
//
// So the count is gone and a title is read whole, against three questions. A product with no listing left shows the tagged
// search with our labelled estimate (lib/estimate.ts), so a right listing refused by mistake costs a price for a day, and a
// wrong one let through costs the reader's trust.
//   1. Do its own words say it is a part, opened, damaged, several, or another finish? (`notAsSold`)
//   2. Is a year, a volume or a series number it names the product's? (`otherNumber`)
//   3. Does it name another product of the same game better than this one, or another set, or leave out what tells this one
//      from the rest? (`namesAnother`) This is read from the catalogue itself, so a new set needs no new rule.
// Game facts (a game's series names, the short names sellers write) are in site.config.ts; this file names no game.
// After changing a rule: `npx tsx scripts/ebay-title-audit.ts --pairs`, and read what it prints by eye.
import type { GameLine, Product, SetInfo } from "@/lib/site-types";
import { tokens } from "@/lib/slug";
import { splitSetCode } from "./match";
import { sealedTypeOf } from "./tcgcsv";
import { NATIVE_LANGUAGE_LINES } from "./wrong-product";

/** The product type, for reading titles: a sleeved booster pack is a booster pack, told from the plain one by its word. */
export const titleTypeOf = (s: string) => {
  const type = sealedTypeOf(s);
  return type === "Sleeved Pack" ? "Booster Pack" : type;
};

// ── 1. Not the whole, sealed, undamaged product ─────────────────────────────

/** Each: what the seller says, why it refuses. A word the product's own name says ("Mystery Box") never counts. */
const NOT_AS_SOLD: [string, RegExp][] = [
  // A part of it, or its wrapping alone.
  ["part", /\bno\s+(?:cards?|(?:booster\s+)?packs?|boosters?|(?:outer\s+)?box(?:es)?|bundles?|decks?|promos?|foils?|holos?|dice|sleeves?|shrink(?:\s*wrap)?|seal|wrap(?:per)?|plastic|cellophane)\b/gi],
  ["part", /\b(?:box(?:es)?|display|case|tin|brick|block|insert|sleeves?|dice|die|binder|coin|promos?|playmat|toploader|decks?|cards?)\s+only(?![a-wyz])|\bonly\s+(?:the\s+)?(?:box|case|tin|insert|promo|deck|cards?)\b|\bcards?\s+with\s+(?:the\s+)?box\b/gi],
  ["part", /\bonly\s+\((?:[^)]*\s)?not\s+included\)|\b(?:box|display|packs?|cards?|promos?)\s+(?:is\s+|are\s+)?not\s+included\b|\bwithout\s+(?:the\s+)?(?:outer\s+)?(?:box|packs?|cards?|promos?|seal|shrink)\b/gi],
  // A deck's cards in their own wrap, without the box and what lies beside them: "ST13 Brick", "Nu Gundam Artwork and Brick".
  ["part", /\bbricks?\b/gi],
  ["part", /\bmissing\b|\bincomplete\b|\bpartial\b|\bspin-?down\b|\bd20\b|\bexclusive\s+to\b/gi],
  ["part", /\bhalf\b|(?<![\d/])1\/2(?![\d/])|\bsamples?\b|\bscratch[- ]resistant\b|\bmagnetic\b/gi],
  // A case to put it in. ("With protector" and "+ acrylic case" is the product, and one more thing with it.)
  ["part", /(?<!(?:\bwith|\bw\/|\bin|\bplus|\+|&)\s*(?:an?\s+|free\s+)?)\b(?:protectors?|acrylic)\b/gi],
  // The promo card out of the box, on its own.
  ["part", /\b(?:etb|elite\s+trainer\s+box|upc)\s+promos?\b(?!\s+(?:booster|english)\b)/gi],
  // Its cards, or the codes on them, sent by email.
  ["part", /\bcode\s+cards?\b|\binstant\s+delivery\b|\bemail(?:ed)?\b|\b(?:complete|full)\s+(?:card\s+)?set\b(?!\s+of\b)|\bcommons\b|\b\d+\s+common\b/gi],
  // The paper that lay in it, or its box folded flat ("Fold-Out Poster Insert **ONLY**", "Beginner's Guide Booklet").
  ["part", /(?<!(?:\bwith|\bw\/|\bplus|\+|&|\band|\bincl(?:udes?|uding|\.)?)\s*(?:an?\s+|free\s+)?(?:[a-z-]+\s+){0,2})\b(?:posters?|booklets?|leaflets?|rule\s?books?)\b|\bflat(?:tened)?\s+(?:booster\s+)?(?:box|display)\b/gi],
  // The basic lands a shop lays out for an event, sold on their own: "The Hobbit Prerelease Land Kit".
  ["part", /\bland\s+(?:kits?|stations?)\b/gi],
  // A line of see-through picture cards sold under the set's name: "Oshi no Ko Clear Card Vol.2 Booster Box".
  ["another product", /\bclear\s+cards?\b/gi],
  // Loose packs that add up to one ("24 Packs, same as Booster Box"), or the shop's demo copy.
  ["part", /\bsame\s+as\b|\bequivalent\s+(?:to|of)\b|\bdemo\b/gi],
  ["several", /\bbulk\b|\bwholesale\b/gi],
  // Opened, or sold to be opened by the seller. ("Unopened", "never opened" and "ready to open" are praise.)
  ["opened", /(?<!\b(?:never|not|un|to|be|been)[\s-]+)\bopen(?:ed)?\b(?!\s+(?:to|for)\b)|(?<!\b(?:never|not|un)[\s-]+)\bused\b|\bcib\b|\bcomplete\s+in\s+box\b/gi],
  ["opened", /\bunsealed\b|\bnot\s+(?:factory\s+)?sealed\b|\blive[\s-]+(?:open(?:ing|ed)?|breaks?|rips?|only)\b|\brip(?:s|ped)?\s+live\b|\brip\s*(?:&|and|n|'n'|\+)\s*ship\b|\b(?:box|case|pack|group|team)\s+breaks?\b|\bspots?\b|\bre-?pack(?:ed|s)?\b|\bre-?seal(?:ed)?\b|\bmystery\b|\bunplayed\b|\bplayed\b|\bpre[\s-]?owned\b|\bupgrade[sd]?\b/gi],
  ["opened", /\bmapped\b|\bscaled\b|(?<!\b(?:non|not|un|never)[\s-]+)\bweighed\b|\b(?:light|heavy)\s+packs?\b/gi],
  // Damaged, or a warning to read on.
  ["damaged", /\b(?:small|slight|minor|tiny|little|has|have|with|w\/|some)\s+(?:[a-z]+\s+){0,2}(?:tears?|rips?|dents?|dings?|creases?|damages?|holes?|wear|cuts?)\b/gi],
  ["damaged", /\b(?:tears?|torn|ripped|dent(?:s|ed)?|ding(?:s|ed)?|damaged?|creased?|bent|crushed|broken?|cracked|chipp(?:ed|ing)|peeling|punctured?|warped|faded|scuff(?:s|ed)?|blemish(?:ed)?|imperfect(?:ions?)?|defect(?:s|ive)?|flaw(?:s|ed)?|error)\b/gi],
  ["damaged", /\bwear\b|\bwater\s+damage\b|\bbroken\s+seal\b|\bseal\s+(?:is\s+)?(?:broken|tear|torn|rip|ripped|loose)\b|\bloose\s+(?:seal|wrap|shrink)\b/gi],
  ["read", /\bread\s+(?:the\s+)?(?:full\s+|entire\s+|item\s+)?desc\w*|\b(?:please|pls|plz|must)\s+read\b|[*(![]\s*read\s*[*)!\]]|\bREAD\s*!|\b(?:see|note|check)\s+(?:the\s+)?(?:desc\w*|photos?|pics?|pictures?)\b|\bas[\s-]is\b|\bminimal\s+pack\w*|\bread\W*$/gi],
  // A played card's grade on a sealed product: it was opened, or it is one card. ("NM" alone is a seller's praise.)
  ["graded", /(?<![a-z0-9])(?:lp|mp|hp|vg|vf|fair)(?![a-z0-9])/gi],
];

/** "Spin-down from the bundle box": a part of it. (A pack "from a sealed box" is a whole pack; "from Japan" is only where.) */
const FROM_A_BOX = /\bfrom\s+(?!(?:japan|(?:the\s+)?usa?|uk|factory|case|store|publisher)\b)(?:the\s+|an?\s+)?[^|]*\b(?:bundle|box|tin|collection|kit)\b/i;

/** Loose packs a seller calls a bundle: "Sleeved Booster Bundle 4 Arts", "Booster Packs 4 Artwork Bundle". */
const LOOSE_BUNDLE = /\bart(?:s|works?)?\s+(?:set|bundle)\b|\b(?:\d+|all|full|complete)\s+(?:x\s*)?(?:different\s+|unique\s+)?(?:pack\s+)?art(?:s|works?)?\b/i;

/** The kinds of pack that are given away, won or sold beside the booster pack of the same set. (A fun pack holds three cards.) */
const OTHER_PACK = /\b(power[\s-]*up|hanger|promo(?:tion(?:al)?)?|event|winner|prize|tournament|topper|sample|demo|fun(?:\s+booster)?)\s+packs?\b/i;

/** How many packs a title says it holds: "3 Booster Packs", "4 Pack", "(5 Packs)", "2 Pk."; never the 17 of "BT17 Booster Pack". */
const PACKS = /(?<![\w/.-])(\d{1,3})\s*[x-]?\s*(?:(?:sealed|play|collector|draft|set|booster|sleeved)\s+){0,3}(?:packs?|pks?)\b/gi;

/** The same said as a count: "Booster Pack (24 Count)". (A pack's own cards are counted up to 15 or so.) */
const PACK_COUNT = /(?<![\w/.-])(1[6-9]|[2-9]\d|\d{3})[\s-]*(?:ct|count)\b/gi;

/** Counts that are no full booster box in the games here: "Box With 34 Packs" is one of 36 with two taken out. */
const NO_FULL_BOX = new Set([11, 13, 17, 19, 21, 22, 23, 26, 27, 29, 31, 33, 34, 35]);

/** "No damage", "without any dents": praise. */
const UNDAMAGED = /\b(?:no|zero|without)\s+(?:[a-z]+\s+)?(?:damages?|dents?|dings?|tears?|rips?|holes?|creases?|wear|flaws?|defects?)\b/gi;

const has = (re: RegExp, s: string) => {
  re.lastIndex = 0;
  return re.test(s);
};
const flat = (s: string) => s.toLowerCase().replace(/1\/2/g, "half").replace(/[\s-]+/g, " ");
/** Whole words only, between blanks: "Dual Impact" does not say "MP". */
const wholeWords = (s: string) => ` ${flat(s).replace(/[^a-z0-9]+/g, " ").trim()} `;

/** Why the title is not one whole, sealed, undamaged copy of this product, or null. */
export function notAsSold(name: string, title: string): string | null {
  const own = flat(name);
  const whole = wholeWords(name);
  const words = title.replace(UNDAMAGED, " ");
  for (const [why, re] of NOT_AS_SOLD) for (const [said] of words.matchAll(re)) if (!whole.includes(wholeWords(said))) return `${why}: ${said}`;
  // One box "case fresh" is not a case.
  if (/\bcase\b/i.test(name) && /\bcase[\s-]+fresh\b/i.test(title)) return "opened: the case";
  // One box in a plastic case is no case of boxes either.
  if (/\bcase\b/i.test(name) && /\b(?:plastic|hard|clear|protective)\s+case\b/i.test(title)) return "part: in a plastic case";
  const type = titleTypeOf(name);
  if (type !== "Booster Pack" && /\bpacks?\s+only\b|\bonly\s+(?:the\s+)?(?:booster\s+)?packs?\b/i.test(title)) return "part: packs only";
  const from = type === "Booster Pack" ? null : title.match(FROM_A_BOX);
  // ("Ghosts From the Past … Display Box" is a name.)
  if (from && !own.includes(flat(from[0]).split(" ").slice(0, 3).join(" "))) return `part: ${from[0]}`;
  // Several copies: "(2)" at the end of a title that is not a count the product carries. ("(11)" is a set's number.)
  const several = title.match(/\(([2-9])\)\s*$/);
  if (several && !new RegExp(`\\b0*${Number(several[1])}\\b`).test(name)) return `several: ${several[0].trim()}`;
  // "Structure Decks x 3", "Event Promo Pack x 2": the product's own unit, several times. ("Booster Pack x 24" on a box's page is
  // what the box holds, and a case or a display says how many it is.)
  const unit = /\b(?:case|display|set\s+of)\b/i.test(name) ? null : (name.match(/\b(?:pack|deck|box|tin|bundle|kit)\b/gi) ?? []).pop();
  const times = unit && title.match(new RegExp(`\\b${unit}(?:e?s)?\\s*x\\s*([2-9]|[1-9]\\d)\\b`, "i"));
  if (times && !new RegExp(`\\b0*${times[1]}\\b`).test(name)) return `several: ${times[0]}`;
  // The same in front: "3 x ( … Mega Pack )", "2 … Booster Packs", "Two … Structure Decks". (A release's own number is none: "Set
  // 2 Rise of the Floodborn"; and "24 x Packs" in front of a box is what it holds.)
  if (unit) {
    const front = title.match(/^\W*(\d{1,2})\s*[x×]\s/i);
    if (front && Number(front[1]) > 1 && (type === "Booster Pack" || Number(front[1]) < 10) && !new RegExp(`\\b0*${Number(front[1])}\\b`).test(name)) return `several: ${front[0].trim()}`;
    const first = name.match(/^\W*(?:the\s+)?([a-z][a-z'’]+)/i)?.[1];
    const counted = first && new RegExp(`\\b${unit}(?:e?s)\\b`, "i").test(title) && title.replace(RELEASE, " ").match(new RegExp(`(?<![\\w.#])([2-9]|two|three|four|five|six)\\s+(?:x\\s+)?(?:the\\s+)?${esc(first)}`, "i"));
    if (counted && !new RegExp(`\\b0*${counted[1]}\\b`, "i").test(name)) return `several: ${counted[0]}`;
  }
  if (/\bpair\b/i.test(title) && !/\bpair\b|\bset\s+of\b/i.test(name)) return "several: pair";
  // "Ghosts from the Past 1 + 2nd Haunting Mini Box": the first and the second, sold together.
  const both = title.match(/(?<![\w.])1(?:st)?\s*(?:\+|&|and)\s*2(?:nd)?(?![\w.]|[\s-]*players?\b)/i);
  if (both && !own.includes(flat(both[0]))) return `several: ${both[0]}`;
  // "… & 2 Starter Decks": the product and something else of its own price. ("+ 4 Packs" is what a tin holds.)
  const beside = title.match(/(?:&|\+|\band\b|\bplus\b)\s*\d+\s*x?\s+(?:[a-z]+\s+){0,2}(?:decks?|box(?:es)?|bundles?|tins?|troves?|kits?|displays?)\b/i);
  if (beside && !has(new RegExp(beside[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), name)) return `several: ${beside[0]}`;
  // "Mini Tin", "Mini Booster Box" are products of their own; "120 Mini Packs" and "10 Mini Boxes" are what a bundle and a
  // display hold, and a box or an edition that is no booster box is the small one sellers call a mini box.
  const mini = title.match(/\bmini\b(?![\s-]*(?:packs?|boxes)\b)([\s-]*box\b)?/i);
  const smallBox = ["Collection", "Special Edition", "Other"].includes(type) && /\bbox\b|\bedition\b/i.test(name);
  if (mini && !/\bmini\b/i.test(name) && !(mini[1] && smallBox)) return "mini";
  // A pack that is no booster pack: "Great Legend BT04 Power Up Pack - 2 Cards", "Terminal Revenge Booster Hanger Pack".
  const kind = type === "Booster Pack" && /\bbooster\b/i.test(name) ? title.match(OTHER_PACK) : null;
  if (kind && !own.includes(flat(kind[1]))) return `another pack: ${kind[0]}`;
  // A pack's page: "Booster Pack Box" is the box of them ("box fresh" is praise), "Mega Pack … Box Set" the set it lies in. (A promo pack comes in
  // a box of its own.)
  const boxed = type === "Booster Pack" && !/\bbox\b|\bpromo\b/i.test(name) ? title.match(/\bpacks?\s+(?:display\s+)?box\b(?![\s-]*fresh)|\bbox\s+set\b/i) : null;
  if (boxed) return `holds more: ${boxed[0]}`;
  // "Premium Checklane - Sealed Display Of 12" on the booster box's page: a display of blisters, the single packs that hang by a till.
  if (/\bcheck[\s-]?lanes?\b/i.test(title) && !/\bcheck[\s-]?lanes?\b|\bblisters?\b/i.test(name)) return "another product: checklane";
  // One deck, tin or set: "Special Edition Booster Display Box" is a display of them. (A booster box is a display.)
  if (type !== "Booster Pack" && type !== "Booster Box" && type !== "Case" && /\bdisplay\b/i.test(title) && !/\bdisplay\b/i.test(name)) return "holds more: display";
  // A tin: "2022 Tin of the Pharaoh's Gods Booster Pack", "… 1st Ed English Pack" is the pack out of it. ("3 Booster Packs" and
  // "2-Booster Pack" are what a tin holds, and sellers do call a mini tin a booster pack.)
  if (type === "Tin" && !/\bmini\b/i.test(name) && /(?<!(?:\d\s*[x-]?|\bwith|\bw\/|\+|&|\bplus|\band)\s*)(?:\bbooster\s+pack\b|\bpack\W*$)/i.test(title) && !/\bpack\b/i.test(name)) return "part: its booster pack";
  // A deck's cards without the box: "Structure Deck … COMPLETE" (nobody says it of a sealed one), "Sealed Deck Out Of Box".
  if (/\bdeck\b/i.test(name) && /\bcomplete\b/i.test(title) && !/\bcomplete\b/i.test(name) && !/\bsealed\b|\bunopened\b|\bnew\b/i.test(title)) return "opened: complete";
  if (type !== "Booster Pack" && /\bunboxed\b|\bout\s+of\s+(?:the\s+|its\s+)?box\b/i.test(title)) return "part: without its box";
  // Loose sleeved packs, or a deck a player has sleeved. (A sleeved pack on the plain pack's page: namesAnother, which knows
  // whether this set's sleeved pack is a product of its own.)
  if (type !== "Booster Pack" && /\bsleeved\b/i.test(title) && !/\bsleeved\b/i.test(name)) return "sleeved";
  if (type === "Bundle" && !/\bart\b/i.test(name)) {
    const m = title.match(LOOSE_BUNDLE);
    if (m) return `loose packs: ${m[0]}`;
    // Two blisters, two battle decks or two Jumpstart packs a seller sells together: "2 … 2-Pack Blister Bundle".
    const inside = title.match(/\bblisters?\b|\bbattle\s+decks?\b|\bjumpstart\b/i);
    if (inside && !own.includes(flat(inside[0]))) return `a seller's bundle: ${inside[0]}`;
    // "5 Pack Bundle" of a product that is a bundle of its own is a seller's bundle of loose packs. A "Booster Bundle" is
    // packs and nothing else, so there it is only the count it says on the box.
    if (!/\bbooster\s+bundle\b/i.test(name) && /(?<![\d/.])\d{1,2}[\s-]*packs?\s+(?:[a-z]+\s+){0,2}bundle\b/i.test(title)) return "loose packs: N pack bundle";
  }
  // "Loose Sealed Contents": a deck without its box. (A loose booster pack is a booster pack.)
  if (type !== "Booster Pack" && /\bloose\b/i.test(title) && !/\bloose\b/i.test(name)) return "part: loose";
  // The finish a name states is the finish a title may state: a foil printing costs more, and "Non-Foil + Foil Edition" is one of each.
  if (/\bfoil\b/i.test(name)) {
    const plainOne = /\bnon[\s-]*foil/i;
    const foil = /\bfoil/i.test(title.replace(/\bnon[\s-]*foil/gi, " "));
    if (foil && plainOne.test(title)) return "several: both finishes";
    if (foil && plainOne.test(name)) return "finish: foil";
    if (plainOne.test(title) && !plainOne.test(name)) return "finish: not foil";
  }
  const spaced = title.replace(/([a-z])([A-Z])/g, "$1 $2");
  const said = [...spaced.matchAll(PACKS)];
  const packs = said.map((m) => Number(m[1]));
  const counts = new Set((name.match(/\d+/g) ?? []).map(Number));
  // One pack is one pack ("2 … Booster Packs", "3 Booster Packs"), and a blister or a bundle holds several.
  if (type === "Booster Pack" && !/\bpacks\b|\bcase\b|\bdisplay\b|\bbox\b|\bblister\b|\bbundle\b/i.test(name)) {
    const lead = title.match(/^\W*(\d{1,2})\s*x?\s.*\bpacks\b/i);
    if (lead) packs.push(Number(lead[1]));
    for (const m of title.matchAll(PACK_COUNT)) packs.push(Number(m[1]));
    if (packs.some((n) => n > 1 && !counts.has(n))) return "several packs";
  }
  // "Destined Rivals Pack Bundle – Sealed Booster Packs - 5-Pack": no booster bundle holds five packs or fewer. (One sold with a
  // box beside it, "Booster Bundle + Surprise Box", is a 2-pack.)
  if (type === "Bundle" && /\bbooster\s+bundle\b/i.test(name) && !name.includes("+")) {
    const few = packs.find((n) => n > 1 && n <= 5 && !counts.has(n));
    if (few) return `loose packs: ${few}`;
  }
  if (type === "Booster Box") {
    // A booster box of five packs or fewer is a shop's mini box (its name would say so), unless the title calls it a display.
    // ("Booster Box (+ 2pks)" is the box and two packs with it.)
    const inBox = said.filter((m) => !/\+\s*$/.test(spaced.slice(0, m.index))).map((m) => Number(m[1]));
    if (!/\bmini\b/i.test(name) && !/\bdisplay\b/i.test(title) && inBox.some((n) => n >= 1 && n <= 5 && !counts.has(n))) return "a mini box";
    const short = packs.find((n) => NO_FULL_BOX.has(n) && !counts.has(n));
    if (short) return `opened: ${short} packs`;
  }
  return null;
}

// ── 2. Another year, volume or series ───────────────────────────────────────

const ROMAN: Record<string, string> = { ii: "2", iii: "3", iv: "4", vi: "6", vii: "7", viii: "8", ix: "9", xi: "11", xii: "12", xiii: "13", xiv: "14", xv: "15", xvi: "16", second: "2", third: "3" };
/** "II", "2", "02", "2nd" and "Second" are one number. */
const numeral = (s: string) => ROMAN[s.toLowerCase()] ?? s.match(/^0*(\d+)(?:st|nd|rd|th)?$/i)?.[1] ?? null;

/** "Vol. 2", "Volume II", "Series 3", "Chapter 1" → vol 2, vol 2, series 3, chapter 1. */
function counted(s: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const m of s.matchAll(/\b(vol(?:ume)?|series|part|wave|chapter)\b\.?\s*#?\s*(\d{1,2}|[ivx]{2,5})(?![\w.])/gi)) {
    const n = numeral(m[2]);
    if (!n) continue;
    const k = m[1].toLowerCase().startsWith("vol") ? "vol" : m[1].toLowerCase();
    out.set(k, (out.get(k) ?? new Set()).add(n));
  }
  return out;
}
const years = (s: string) => new Set([...s.matchAll(/(?<![\d/.])(20[0-3]\d)(?![\d/])/g)].map((m) => m[1]));

/** The print run a name or title states ("1st Edition", "Unlimited Edition"), or null: none, or more than one. */
const EDITIONS: [string, RegExp][] = [
  ["1st edition", /\b1st\s+ed(?:ition|\.)?(?![a-z])|\bfirst\s+edition\b/gi],
  ["unlimited edition", /\bunl(?:im(?:it)?(?:ed)?|td|mtd)?\b\.?(?:\s+ed(?:i?tion|\.)?(?![a-z]))?/gi],
];
function editionSaid(s: string): string | null {
  const said = EDITIONS.filter(([, re]) => has(re, s)).map(([n]) => n);
  return said.length === 1 ? said[0] : null;
}

/** A year, volume or series number the title names and the product does not, or the other way round; null when they agree. */
export function otherNumber(p: Product, setName: string, title: string): string | null {
  const own = `${p.name} ${setName}`;
  const ed = editionSaid(p.name);
  const edSaid = editionSaid(title);
  if (ed && edSaid && ed !== edSaid) return edSaid;
  // A second printing, on the page of the first or the other way round: "Solo Leveling Re-Print Booster Box English".
  if (ed === "1st edition" && !edSaid && /\bre-?\s?print(?:ed|s)?\b|\b(?:2nd|second)\s+(?:ed(?:ition|\.)?|print(?:ing)?)(?![a-z])/i.test(title)) return "a reprint";
  if (edSaid === "1st edition" && /\bsecond\s+edition\b/i.test(p.name)) return edSaid;
  const y = years(p.name);
  if (y.size) {
    const said = years(title);
    // Three years are three releases sold together ("Mega Tin Set 2020, 2021, 2022").
    if (said.size > 2 || (said.size && ![...said].some((t) => y.has(t)))) return `year ${[...said].join(",")}`;
  }
  const mine = counted(own);
  const theirs = counted(title);
  const named = (n: string) => new RegExp(`(?<!\\d)0*${n}(?!\\d)`).test(foldNumerals(own));
  for (const [k, said] of theirs) {
    const have = mine.get(k);
    // A second volume of a product whose name counts none is another product; a "Special Series 2" may be its own code.
    if (have ? ![...said].some((n) => have.has(n)) : k === "vol" && [...said].every((n) => Number(n) > 1 && !named(n))) return `${k} ${[...said].join(",")}`;
  }
  // "Secret Lair Ultimate Edition II": the second of a name that counts none.
  const sequel = title.match(/\bedition\s+([ivx]{2,5})\b/i);
  if (sequel && !named(numeral(sequel[1]) ?? "")) return `edition ${sequel[1]}`;
  // The second volume is only a title that says so: the first is what sellers leave unsaid.
  const vol = mine.get("vol");
  if (vol && ![...vol].includes("1")) {
    const t = foldNumerals(title);
    if (![...vol].some((n) => new RegExp(`(?<!\\d)0*${n}(?!\\d)`).test(t))) return `vol ${[...vol].join(",")} not named`;
  }
  return null;
}
const foldNumerals = (s: string) => s.replace(/\b[ivx]{2,5}\b/gi, (w) => numeral(w) ?? w);

// ── 3. Another product, or another set, named better ────────────────────────

/** Words sellers add or leave out without meaning another product, and the words every product of a type shares. */
const NOISE = new Set([
  "the", "a", "an", "of", "and", "in", "on", "to", "for", "with", "at", "by", "from", "is", "x",
  "tcg", "ccg", "ocg", "card", "game", "trading", "new", "sealed", "factory", "english", "en",
  "exclusive", "edition", "traditional", "retail", "lgs", "hobby", "version", "ver", "set", "sets",
  "booster", "box", "pack", "display", "case", "deck", "tin", "bundle", "collection", "product", "misc",
  "drop", "superdrop", "series", "vol", "volume", "count", "ct",
]);
const singular = (t: string) => (t.length > 3 ? t.replace(/xes$/, "x").replace(/(?<!s)s$/, "") : t);
/** The shop a product was made for: "(Target Exclusive)", "(Sam's Club)". A seller who leaves it out means the same product,
 *  unless the plain one exists too (then the title is the plain one's: namesAnother). */
const SHOPS = ["Target", "Walmart", "GameStop", "Costco", "Sam's Club", "Best Buy", "Dollar General", "WPN"];
/** A pack or bundle, a box, or a display of them ("Booster Bundle", "Build & Battle Box", "Build & Battle Box Display"). */
const holds = (s: string) => (/\bdisplays?\b/i.test(s) ? 3 : /\bbox(?:es)?\b/i.test(s) ? 2 : 1);

interface Named {
  id: number;
  setId: number;
  /** Its set's codes, as codesIn() reads them: "op9", "st13". */
  codes: Set<string>;
  name: string;
  type: string;
  /** The words that tell it from the game's other products, in the order its name says them. */
  words: Set<string>;
  /** The words its name puts in brackets, when they tell it from another: "[Drifloon]", "(Wave 1 - Blue)". */
  design: string[];
  /** How much it holds, by its name: a pack or bundle 1, a box 2, a display of them 3. */
  holds: number;
}

interface LineNames {
  products: Named[];
  /** `code`: the set's code when it is letters alone ("TOCH"), as sellers write it. */
  sets: { id: number; name: string; code: string; words: Set<string> }[];
  /** Every set's codes, as codesIn() reads them. */
  codes: Set<string>;
  /** Phrases that name the game itself, longest first: taken off names and titles before their words are read. */
  game: RegExp | null;
  series: { phrase: RegExp; words: Set<string> }[];
  /** Words of the names sellers leave out (GameLine.titles.optional). */
  optional: Set<string>;
  /** Kinds sold beside the plain product (GameLine.titles.kinds). */
  kinds: { name: string; phrase: RegExp }[];
  /** The short names of what a product's own name says, by the words they stand for: "se" for "special". */
  shortOf: { short: string[]; words: Set<string> }[];
  /** The short names sellers write, spelled out (GameLine.titles.short). */
  short: [RegExp, string][];
  /** The sets of the same game's list in its own language that this list has not: "Raging Surf" beside "Paradox Rift". */
  abroad: { name: string; phrase: RegExp }[];
}

export interface ListingNames {
  line: Map<string, LineNames>;
  lineOfSet: Map<number, string>;
  setName: Map<number, string>;
  of: Map<number, Named>;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const phraseRe = (phrases: string[]) => {
  const list = [...new Set(phrases.map((p) => p.trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  // "Scarlet & Violet", "Scarlet and Violet" and "Scarlet Violet" are one phrase.
  const loose = (p: string) => esc(p).replace(/\s+(?:&|and)\s+/gi, " & ").replace(/[\s:!'’.-]+/g, "[\\s:!'’.\\u2010-\\u2015-]*").replace(/&/g, "(?:&|and)?");
  return list.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.map(loose).join("|")})(?![\\p{L}\\p{N}])`, "giu") : null;
};
const plain = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");

/** Set codes, as TCGplayer and sellers write them: "OP-09", "OP09" → op9; "SV9a" → sv9a; "UE27BT" → ue27bt. */
const CODE = /(?<![\p{L}\p{N}])([A-Z]{1,4})-?0*(\d{1,3})([A-Z]{0,2})(?![\p{L}\p{N}]|[.]\d)/giu;
interface Code {
  code: string;
  number: string;
}
const codesIn = (s: string): Code[] => [...s.matchAll(CODE)].map((m) => ({ code: `${m[1]}${m[2]}${m[3]}`.toLowerCase(), number: m[2] }));

/** A number that only counts what is inside: "24 Packs", "2 Booster Packs", "50 cards", "(120 ct)". It is no volume, no series
 *  and no year, so it is read as a word of its own ("24n"): "Double Pack Set Vol. 12 - 2 Booster Packs" is not Volume 2. */
const COUNT = /(?<![\w.#-])(?<!\b(?:vol|volume|series|part|wave|chapter|set|deck|season)\.?\s*)(\d{1,3})(?=[\s-]*x?[\s-]*(?:packs?|pks?|ct|count|cards?|boosters|boxes|decks|players?)\b|[\s-]*x?\s*(?:(?:sealed|new|play|collector|draft|set|booster|sleeved|mini)\s+){1,3}(?:packs|boxes|cards|decks|pack(?=\s+(?:blister|case|box|bundle|set|lot|display)))\b)/gi;

/** "[Set of 2]": two of them sold as one. A word of its own ("2of"), for a release has a number too: "Set 2 EN". */
const SET_OF = /\bset\s+of\s+(\d{1,2})\b/gi;
/** "Set 2", "[Set 2]": the release's number, not how many the listing holds. ("Theme Deck Set 2 deck" is how many.) */
const RELEASE = /\b(?:set|wave|series|season|part|chapter|vol(?:ume)?)\b\.?\s*[-#]?\s*\d{1,2}\b(?!\s*(?:x\b|decks?\b|tins?\b|boxes\b|packs?\b))/gi;

function wordsOf(s: string, game: RegExp | null): Set<string> {
  // "2.0" is one word, never a 2 and a 0; so is a set's code ("OP-09"), and a count of packs is no number of the product's.
  let t = plain(s).replace(/(\d)\.(\d)/g, "$1p$2").replace(SET_OF, " $1of ").replace(CODE, (_, a, n, b) => ` ${a}${n}${b} `).replace(COUNT, "$1n ");
  if (game) t = t.replace(game, " ");
  // The print run is read on its own (otherNumber): "1st Edition" tells no product from another here.
  for (const [, re] of EDITIONS) t = t.replace(re, " ");
  const out = new Set<string>();
  for (const w of tokens(t)) {
    const f = numeral(w) ?? singular(w);
    if (!NOISE.has(f) && !NOISE.has(w)) out.add(f);
  }
  return out;
}

/** The catalogue's own names, read once before a pass: what else a title of this game could be. */
export function listingNames(products: Product[], sets: SetInfo[], lines: readonly GameLine[] | undefined): ListingNames {
  const lineOfSet = new Map(sets.map((s) => [s.id, s.line ?? ""]));
  const codesOf = new Map(sets.map((s) => [s.id, new Set(codesIn(`${s.code} ${s.name.match(/^[^:\s]+(?=:)/)?.[0] ?? ""}`.replace(/_\w+/g, " ").replace(/(\d)-(?=[A-Z])/gi, "$1 ")).map((c) => c.code))]));
  const line = new Map<string, LineNames>();
  const of = new Map<number, Named>();
  const setName = new Map<number, string>();
  const info = new Map((lines ?? []).map((l) => [l.id, l]));
  const at = (id: string): LineNames => {
    let l = line.get(id);
    if (!l) {
      const g = info.get(id);
      const called = g ? [g.name, plain(g.name), g.short, plain(g.short), g.ebayQuery, g.seo?.name ?? "", ...(g.amazon?.any ?? []), ...(g.titles?.also ?? [])] : [];
      const game = phraseRe(called);
      l = { products: [], sets: [], codes: new Set(), game, series: (g?.titles?.series ?? []).map((n) => ({ phrase: phraseRe([n])!, words: wordsOf(n, game) })), optional: new Set([...SHOPS, ...(g?.titles?.optional ?? [])].flatMap((n) => [...wordsOf(n, game)])), kinds: (g?.titles?.kinds ?? []).map((n) => ({ name: n.split("|")[0], phrase: phraseRe(n.split("|"))! })), short: Object.entries(g?.titles?.short ?? {}).map(([k, v]) => [phraseRe([k])!, ` ${k} ${v} `]), shortOf: Object.entries(g?.titles?.short ?? {}).map(([k, v]) => ({ short: tokens(k), words: wordsOf(v, game) })), abroad: [] };
      line.set(id, l);
    }
    return l;
  };
  for (const s of sets) {
    const id = s.line ?? "";
    const g = info.get(id);
    const l = at(id);
    const name = splitSetCode(s.name, g?.numberedSets, g?.seriesSets).name || s.name;
    setName.set(s.id, name);
    for (const c of codesOf.get(s.id) ?? []) l.codes.add(c);
    l.sets.push({ id: s.id, name, code: /^[A-Z]{3,5}$/.test(s.code) ? s.code.toLowerCase() : "", words: wordsOf(name, l.game) });
  }
  for (const p of products) {
    if (p.kind !== "sealed") continue;
    const l = at(lineOfSet.get(p.setId) ?? "");
    const words = wordsOf(splitSetCode(p.name).name, l.game);
    const design = [...wordsOf((p.name.match(/[[(][^\])]*(?:[\])]|$)/g) ?? []).join(" "), l.game)].filter((w) => words.has(w) && !l.optional.has(w));
    const n: Named = { id: p.id, setId: p.setId, codes: codesOf.get(p.setId) ?? new Set(), name: p.name, type: titleTypeOf(p.name), words, design, holds: holds(p.name) };
    of.set(p.id, n);
    if (p.sealedType !== "Insert") l.products.push(n);
  }
  // Read by its whole name, and only where two words of it are no series' ("Violet ex" stands in many a Scarlet & Violet title).
  for (const [id, l] of line) {
    const g = info.get(id);
    if (!g || NATIVE_LANGUAGE_LINES.has(id)) continue;
    for (const native of NATIVE_LANGUAGE_LINES) {
      if (!info.get(native)?.name.startsWith(g.name)) continue;
      for (const s of line.get(native)?.sets ?? []) {
        const telling = [...s.words].filter((w) => !l.series.some((x) => x.words.has(w)));
        if (telling.length < 2 || l.sets.some((o) => o.words.size && (subset(o.words, s.words) || subset(s.words, o.words)))) continue;
        l.abroad.push({ name: s.name, phrase: phraseRe([s.name])! });
      }
    }
  }
  return { line, lineOfSet, setName, of };
}

/** One letter wrong, missing or swapped in a long word is a seller's typo, not another word. */
function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1 || (a.length === b.length && a.length - i - j === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]);
}

const YEAR = /^20\d\d$/;
const NUMBER = /^\d+(?:p\d+)?n?$/;
/** The same words but for a number: "Trainer's Toolkit (2020)" and "(2022)", "Volume 1" and "Volume 2". */
function sameButNumber(a: Set<string>, b: Set<string>): boolean {
  const x = [...a].filter((w) => !NUMBER.test(w));
  const y = [...b].filter((w) => !NUMBER.test(w));
  return x.length === y.length && x.every((w) => b.has(w));
}
const subset = (a: Set<string>, b: { has(w: string): boolean }) => [...a].every((w) => b.has(w));

/** The other product or set the title names, or null; or what the title leaves out of this product's name. */
export function namesAnother(p: Product, title: string, names: ListingNames): string | null {
  const me = names.of.get(p.id);
  const l = names.line.get(names.lineOfSet.get(p.setId) ?? "");
  if (!me || !l) return null;
  // "(1)", "1x", "x1": one of it, no number of the product's.
  let text = title.replace(/\(\s*1\s*\)|(?<![\w.])(?:1\s?x|x\s?1)(?![\w.])/gi, " ");
  for (const [re, long] of l.short) text = text.replace(re, long);
  // "Non-Enhanced" on the enhanced box's page; on the plain box's page it says no more than the plain name does.
  for (const w of me.words) if (new RegExp(`(?<![a-z])(?:non|not)[\\s-]+${esc(w)}(?![a-z])`, "i").test(text) && !new RegExp(`(?<![a-z])(?:non|not)[\\s-]+${esc(w)}`, "i").test(me.name)) return `not ${w}`;
  text = text.replace(/(?<![a-z])non[\s-]+([a-z]+)/gi, (said, w) => (me.words.has(singular(w.toLowerCase())) ? said : " "));
  // "8 Yu-Gi-Oh Star Pack …": a count in front of the game's own name. (A case and a display say how many they are.)
  const lot = l.game && !/\b(?:case|display|set\s+of)\b/i.test(p.name) ? plain(title).match(/^\W*([2-9]|[12]\d)\s+(.*)/) : null;
  if (lot && lot[2].search(l.game!) === 0 && !new RegExp(`\\b0*${lot[1]}\\b`).test(p.name)) return `several: ${lot[1]} in front`;
  // "DUELISTPACK JADEN YUKI 2": two words run together.
  text = text.replace(/(?<![\p{L}\p{N}])(\p{L}{4,})(pack|deck|box|bundle)(?!\p{L})/giu, (run, a, b) => (me.words.has(singular(run.toLowerCase())) ? run : `${a} ${b}`));
  const t = wordsOf(text, l.game);
  // "ST13" is Starter Deck 13 when that is its set's code; "OP-06" is no "Double Pack Set Volume 6".
  const codes = codesIn(plain(text));
  // "[Set of 2]": "2 Decks", "Set of Two (2)", "2 Set Starter Decks", "both"; never the 2 of "Set 2 EN".
  const held = wordsOf(text.replace(RELEASE, " "), l.game);
  const says = (n: Named, w: string) => {
    const of = w.match(/^(\d+)of$/)?.[1];
    if (of) return held.has(w) || held.has(`${of}n`) || (held.has(of) && !me.words.has(of)) || (of === "2" && /\b(?:both|pair|two)\b/i.test(text));
    return t.has(w) || (NUMBER.test(w) && codes.some((c) => c.number === w && n.codes.has(c.code)));
  };
  // Is a word of THIS product in the title? A typo, or two words run together ("PokeBall", "Life Stream"), counts for it and
  // never for another product. A word of its own is no other word of its own: "Deadpool" does not say "Pool".
  // Nor is the game's own name: "Yugioh Starter Deck Kaiba Reloaded" does not say the Yugi of "Yugi Reloaded".
  const compact = tokens(l.game ? plain(text).replace(l.game, " ") : plain(text)).filter((w) => !me.words.has(singular(w))).join("");
  const set = l.sets.find((s) => s.id === p.setId);
  const setWords = set?.words ?? new Set<string>();
  // The set's code says the set's name: "SV8a Booster Box Japanese" is Terastal Fest ex, whatever the seller calls it. (A game
  // that is another game's in one language shares its codes, so there the language is said too.)
  const own = codes.some((c) => me.codes.has(c.code));
  const byCode = own && (!NATIVE_LANGUAGE_LINES.has(names.lineOfSet.get(p.setId) ?? "") || /\bjap(?:an(?:ese)?)?\b|\bjpn?\b|日本/i.test(text));
  // Another set's code and not this one's: "GHOSTS FROM THE PAST 2 GFP2 BOOSTER PACK" is the second set's. (Only packs and boxes:
  // the title of a set that holds several counts what is in it.)
  const inName = codesIn(me.name).map((c) => c.code);
  const other = !own && (me.type === "Booster Pack" || me.type === "Booster Box") && !codes.some((c) => inName.includes(c.code)) ? codes.find((c) => l.codes.has(c.code)) : undefined;
  if (other) return `set code ${other.code}`;
  const mine = (w: string) => says(me, w) || (byCode && setWords.has(w)) || (w.length >= 4 && compact.includes(w)) || [...t].some((x) => near(w, x));
  const missing = new Set([...me.words].filter((w) => !mine(w)));
  // Words the title may carry without meaning anything else: this product's, its set's, and a series named in full.
  const explained = new Set([...me.words, ...setWords]);
  for (const s of l.series) {
    s.phrase.lastIndex = 0;
    // The series' name is only a series' name beside the product's own: "Mega Evolution Pitch Black Booster Bundle".
    if (s.phrase.test(plain(title)) && ![...me.words].every((w) => s.words.has(w))) for (const w of s.words) explained.add(w);
  }
  for (const s of l.shortOf) if (subset(s.words, explained)) for (const w of s.short) explained.add(w);
  // A kind this game sells beside the plain product ("Pokemon Center"): the name and the title both say it, or neither does.
  for (const k of l.kinds) {
    const own = has(k.phrase, plain(me.name));
    if (own !== has(k.phrase, plain(text))) return `kind ${k.name}${own ? " not named" : ""}`;
  }
  if (/\bcollector'?s?\s+edition\b/i.test(plain(me.name)) && !/\bcollector['’]?s?\s+(?:ed(?:t|ition)?|commander|deck)\b/i.test(plain(title)) && !/\bCE\b/.test(title)) return "not the collector's edition";
  /** A name of such a kind is only named by a title that says the kind: "Mega Tin" does not say "Tin Mega Pack". */
  const otherKind = (name: string) => l.kinds.some((k) => has(k.phrase, plain(name)) && !has(k.phrase, plain(text)));
  const inOrder = [...t].filter((w) => me.words.has(w)).join(" ");
  const said = ` ${tokens(plain(text)).join(" ")} `;
  const run = editionSaid(title);
  for (const s of l.abroad) if (has(s.phrase, plain(text)) && !has(s.phrase, plain(me.name))) return `set ${s.name} (another language)`;
  for (const q of l.products) {
    if (q.id === me.id || q.type !== me.type || !q.words.size) continue;
    if (q.words.size === me.words.size && subset(q.words, me.words)) {
      // Told apart by the print run: "… Booster Pack Unlimited" is the "[Unlimited Edition]" page's, where there is one, and a
      // title that states none is the page's whose name states none.
      if (run && q.holds === me.holds && !editionSaid(me.name) && editionSaid(q.name) === run) return `${q.name} (edition)`;
      if (!run && q.holds === me.holds && editionSaid(me.name) && !editionSaid(q.name) && !/\b1st\b/i.test(title)) return `${q.name} (no edition said)`;
      // Told apart only by how much it holds: a bundle and a display of ten, a pack and its box. (Cases: wrongCase, ebay.ts.)
      if (me.type !== "Case" && q.holds > me.holds && holds(title) >= q.holds) return `${q.name} (holds more)`;
      if (me.type !== "Case" && q.holds < me.holds && holds(title) < me.holds) return `${q.name} (holds less)`;
      // Or by the order of the same words: "Cats Are Better Than Dogs" and "Dogs Are Better Than Cats".
      const theirs = [...q.words].join(" ");
      if (inOrder === theirs && theirs !== [...me.words].join(" ")) return `${q.name} (word order)`;
      continue;
    }
    if (![...q.words].every((w) => says(q, w)) || otherKind(q.name)) continue;
    const extra = [...q.words].filter((w) => !explained.has(w));
    const more = extra.length > 0;
    if (missing.size) {
      // The title is all of the other's name and not all of this one's: it adds something of the other's, or it leaves out
      // everything that tells this one from it ("Elite Trainer Box" on the Pokémon Center box's page).
      if (more) return `${q.name} (missing ${[...missing].join(" ")})`;
      const own = [...me.words].filter((w) => !q.words.has(w));
      if (own.length && own.every((w) => missing.has(w))) return `${q.name} (missing ${own.join(" ")})`;
    } else if (more) {
      if (subset(me.words, q.words)) return `${q.name} (more exact)`;
      // A name of one word is a word many titles carry ("25th Anniversary … Booster Pack"): only the whole name counts.
      if (q.words.size === 1 && !said.includes(` ${tokens(plain(q.name)).join(" ")} `)) continue;
      // "Starter Deck 05: Iron Bloom" beside "Iron Bloom Bonus Pack": the number is the same deck's, and this one says more.
      if (extra.every((w) => NUMBER.test(w)) && [...q.words].some((w) => !NUMBER.test(w)) && [...me.words].some((w) => !NUMBER.test(w) && !q.words.has(w))) continue;
      // Both named in full: a lot, a choice of several, or a seller piling up words. A year alone is only the year it came
      // out, unless the year is what tells the two apart ("Holiday Calendar 2024" and 2025).
      if (extra.some((w) => !YEAR.test(w)) || [...me.words].some((w) => YEAR.test(w))) return `${q.name} (both named)`;
    }
  }
  // A product of this set whose name says no type ("Turtle Team-Up") is named by its words alone, on any product's page.
  for (const q of l.products)
    if (q.type === "Other" && me.type !== "Other" && q.setId === me.setId && subset(q.words, t) && [...q.words].filter((w) => !explained.has(w)).length > 1) return `${q.name} (both named)`;
  // One telling word in five may be missing, no more: "Battles of Legend: Monster's Revenge" is not "Battles of Legend:
  // Armageddon", whatever else the two titles share. A word sellers leave out (the game's own list), a "+" and a number no
  // other product differs by (a year, the 10 of "Starter Deck 10: Generation Pulse") may be missing.
  const told = [...me.words].filter((w) => !missing.has(w) || (!l.optional.has(w) && !w.includes("+")));
  const others = l.products.filter((q) => q.id !== me.id && q.type === me.type && sameButNumber(q.words, me.words));
  const fewWords = told.filter((w) => !NUMBER.test(w)).length < 2;
  const need = told.filter((w) => !missing.has(w) || !NUMBER.test(w) || fewWords || others.some((q) => !q.words.has(w)));
  const lost = need.filter((w) => missing.has(w));
  if (lost.length > need.length * 0.2) return `missing ${lost.join(" ")}`;
  // The design in brackets is said, most of it at least: a blister "[Drifloon]" is not one with a Whimsicott. (A count in
  // brackets, "(3-Pack)", is none: `need` asks for it where another product differs by it.)
  const unsaid = me.design.filter((w) => missing.has(w) && need.includes(w));
  if (unsaid.length * 2 > me.design.length) return `missing ${unsaid.join(" ")}`;
  // Another set's name: one that is this set's and more ("Ghosts From the Past: The 2nd Haunting"), or any set at all beside a
  // name that is only a series' ("Scarlet & Violet Paradox Rift Booster Bundle" is no Scarlet & Violet Booster Bundle).
  // Beside any other product it says nothing: the set its release belongs to, the card on the pack, the packs in the tin.
  if (!setWords.size || ![...setWords].some((w) => me.words.has(w))) return null;
  const bySeries = l.series.some((s) => subset(me.words, s.words));
  for (const s of l.sets) {
    if (s.id === p.setId || !s.words.size || !subset(s.words, t) || otherKind(s.name)) continue;
    if ((bySeries || subset(setWords, s.words)) && [...s.words].some((w) => !explained.has(w))) return `set ${s.name}`;
  }
  return null;
}

/** Why an eBay title is not this sealed product, or null. */
export function refusedTitle(p: Product, title: string, names: ListingNames | null): string | null {
  return notAsSold(p.name, title) ?? otherNumber(p, names?.setName.get(p.setId) ?? "", title) ?? (names ? namesAnother(p, title, names) : null);
}
