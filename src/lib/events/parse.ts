// Reads a shop's own event ticket ("Riftbound: Legacy Pre-Rift | Sunday 24th January | 12:00") into dated events.
// Rules may only refuse: no single game, no certain date, a date that disagrees with its weekday, or a boxed product in
// the events shelf means no event. A missing event costs little; a wrong date sends someone to a closed shop.

export const EVENT_GAMES = {
  riftbound: /\briftbound\b|\bpre[- ]?rift\b|\bnexus (night|afternoon|cup)s?\b|\bsummoner skirmish/i,
  lorcana: /\blorcana\b/i,
  magic: /\bmagic\b(?!\s*(8|eight)\b)|\bmtg\b|\bfnm\b|\bc?edh\b/i,
  pokemon: /\bpok[eé]mon\b/i,
  onepiece: /\bone ?piece\b/i,
  yugioh: /\byu-?gi-?oh\b|\bygo\b/i,
  gundam: /\bgundam\b/i,
  cyberpunk: /\bcyberpunk\b/i,
  swu: /\bstar wars?:? ?-? ?unlimited\b|\bswu\b/i,
  fab: /\bflesh ?(and|&|n|\+) ?blood\b|\bfab\b/i,
  // Read only so that a title naming one of these beside another game is refused.
  digimon: /\bdigimon\b/i,
  dragonball: /\bdragon ?ball\b|\bdbs\b/i,
  other: /\bwarhammer\b|\bweiss\b|\bd&d\b|\bdungeons (and|&) dragons\b|\bunion arena\b|\bvanguard\b|\bwarmachine\b|\bsorcery\b|\bvgc\b|\bpok[eé]mon (go|champions|unite)\b|\bgunpla\b|\bgundam assemble\b|\bpaint(ing)?\b|\bhololive\b|\baltered\b|\bgrand archive\b|\bsmash\b|\bmario\b|\bnaruto\b|\bgodzilla\b|\bchess\b|\bcatan\b|\b40k\b|\btekken\b|\bstreet fighter\b|\bmahjong\b|\bshadowverse\b|\bbattle spirits\b|\btopps\b|\bmarvel champions\b/i,
} as const;
export type EventGame = keyof typeof EVENT_GAMES;
export const PUBLISHED_GAMES: EventGame[] = ["riftbound", "lorcana", "magic", "pokemon", "onepiece", "yugioh", "gundam", "cyberpunk", "swu", "fab"];

export type EventKind = "prerelease" | "release" | "competitive" | "learn" | "play";
export type ShopEvent = { date: string; time: string | null; name: string; kind: EventKind; price: number | null; from: boolean; open: boolean };
export type EventListing = { title: string; type?: string; tags?: string[] | string; collection: string; published?: string | null; variants: { title: string; price: string | number | null; available: boolean }[] };

const EVENTISH = /event|ticket|tournament|tournoi|torneo|turnier|toernooi|pre-?release|avant-?premi|pre[- ]?rift|nexus|locals|league|ligue|liga|weekly|skirmish|championship|qualifier|challenge|cup\b|draft|sealed (deck|play|league)|entry|armou?ry|showdown|learn to play|friday night|casual|regional|\bnight\b|meet ?up|inscription|registration|teilnahme|store play|brawl|battle/i;
const SHELF = /event|ticket|tournament|tourno|torneo|turnier|evenement|evento|veranstaltung|calendar/i;
const PRODUCT = /\b(booster (box|display|pack|bundle|case)|elite trainer|etb|display|case of|playmat|sleeves?|binder|deck ?box|figure|statue|plush|model kit|starter deck|1\/\d{2,3}|hg|mg|rg|near mint|foil|psa|cgc|bgs|promo(tional)?|pre-?order|gift card|merch|t-?shirt|hoodie|kit)\b/i;
const NEVER = /\b(online|webcam|virtual|remote|spelltable|box ?break|break(s|er)?|live ?rip|whatnot|cancel+ed|annul[ée]e?|postponed|release date|test product|copy of|do not buy|past event|season pass|membership|birthday|table (hire|rental|booking)|private (event|party)|vendor|spectator|pass for)\b|\(copie\)/i;

const MONTHS: [RegExp, number][] = [
  [/^(jan|janv|january|janvier|januar|januari|enero|gennaio|janeiro)$/, 1],
  [/^(feb|february|f[ée]v|f[ée]vrier|februar|februari|febrero|febbraio|fevereiro)$/, 2],
  [/^(mar|march|mars|m[äa]rz|maart|marzo|mar[çc]o)$/, 3],
  [/^(apr|april|avr|avril|abril|aprile)$/, 4],
  [/^(may|mai|mayo|maggio|mei|maio)$/, 5],
  [/^(jun|june|juin|juni|junio|giugno|junho)$/, 6],
  [/^(jul|july|juil|juillet|juli|julio|luglio|julho)$/, 7],
  [/^(aug|august|ao[ûu]t|agosto|augustus)$/, 8],
  [/^(sep|sept|september|septembre|septiembre|settembre|setembro)$/, 9],
  [/^(oct|okt|october|octobre|oktober|octubre|ottobre|outubro)$/, 10],
  [/^(nov|november|novembre|noviembre|novembro)$/, 11],
  [/^(dec|d[ée]c|dez|december|d[ée]cembre|dezember|diciembre|dicembre|dezembro)$/, 12],
];
const monthOf = (w: string) => MONTHS.find(([re]) => re.test(w.toLowerCase().replace(/\.$/, "")))?.[1] ?? 0;

// Full words, and the short forms that cannot be mistaken for something else.
const DAYS: [RegExp, number][] = [
  [/\b(sun|sundays?|dimanches?|sonntags?|domingos?|domenica|zondag)\b/i, 0],
  [/\b(mon|mondays?|lundis?|montags?|lunes|luned[ìi]|maandag|segunda-feira)\b/i, 1],
  [/\b(tues?|tuesdays?|mardis?|dienstags?|martes|marted[ìi]|dinsdag|ter[çc]a-feira)\b/i, 2],
  [/\b(wed|weds|wednesdays?|mercredis?|mittwochs?|mi[ée]rcoles|mercoled[ìi]|woensdag|quarta-feira)\b/i, 3],
  [/\b(thur?s?|thursdays?|jeudis?|donnerstags?|jueves|gioved[ìi]|donderdag|quinta-feira)\b/i, 4],
  [/\b(fri|fridays?|vendredis?|freitags?|viernes|venerd[ìi]|vrijdag|sexta-feira)\b/i, 5],
  [/\b(sat|saturdays?|samedis?|samstags?|s[áa]bados?|sabato|zaterdag)\b/i, 6],
];

const WEEKDAY = `(?:${DAYS.map(([re]) => re.source.replace(/\\b/g, "")).join("|")})`;
const DAY = 86_400_000;
const iso = (y: number, m: number, d: number) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
};
const ms = (day: string) => Date.parse(`${day}T00:00:00Z`);

type Raw = { y: number | null; m: number; d: number };
type Market = string;
/** Left where a date was, so cleanName can take the weekday beside it too. */
const MARK = " \u0001 ";

/** Every date a text writes, or null when it writes one we cannot read for certain (a range, 03/04 in Canada). */
function rawDates(text: string, market: Market): { dates: Raw[]; rest: string } | null {
  let rest = text;
  const dates: Raw[] = [];
  const take = (re: RegExp, read: (m: string[]) => Raw | null | "refuse"): boolean => {
    let ok = true;
    rest = rest.replace(re, (...a: string[]) => {
      const r = read(a);
      if (r === "refuse") ok = false;
      else if (r) { dates.push(r); return MARK; }
      return a[0];
    });
    return ok;
  };
  // 2027-01-24, 2027/01/28
  take(/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/g, (a) => ({ y: +a[1], m: +a[2], d: +a[3] }));
  // 23.01.2027, 10/16/26, 01/22
  const numeric = take(/(?<![\d/$€£.])(\d{1,2})([/.-])(\d{1,2})(?:\2(20\d\d|\d\d))?(?![\d/%]|\.\d)/g, (a) => {
    const [x, sep, z, yr] = [+a[1], a[2], +a[3], a[4]];
    if (!yr && sep !== "/") return null; // 7-21 and 6.30 are not dates
    if (!yr && a[1] === "24" && a[3] === "7") return null;
    if (x < 1 || z < 1 || (x > 12 && z > 12) || x > 31 || z > 31) return null;
    const y = yr ? (yr.length === 2 ? 2000 + +yr : +yr) : null;
    if (x > 12) return { y, m: z, d: x };
    if (z > 12) return { y, m: x, d: z };
    if (x === z || market === "US") return { y, m: x, d: z };
    if (market === "CA") return "refuse";
    return { y, m: z, d: x };
  });
  if (!numeric) return null;
  const W = "([a-zàâäçéèêûü]{3,10})\\.?";
  // A run of days ("Dec 6-27", "2-3 Jan") is several dates or a season: refuse.
  const range = new RegExp(`\\b${W}\\s*\\d{1,2}(?:st|nd|rd|th)?\\s*(?:-|–|to|&|and|,)\\s*\\d{1,2}(?:st|nd|rd|th)?(?![\\d:]|\\s*(?:am|pm|h\\b))|\\b\\d{1,2}(?:st|nd|rd|th)?\\s*(?:-|–|to|&|and)\\s*\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${W}`, "gi");
  for (const a of rest.matchAll(range)) if (monthOf(a[1] ?? a[2] ?? "")) return null;
  // January 24th, 2027 / Jan 23rd / Jan. 2
  take(new RegExp(`(?<![a-zàâäçéèêûü])${W}\\s*(\\d{1,2})(?:st|nd|rd|th)?(?![\\d:]|\\s*(?:am|pm)\\b)(?:,?\\s*(20\\d\\d))?`, "gi"), (a) => (monthOf(a[1]) ? { y: a[3] ? +a[3] : null, m: monthOf(a[1]), d: +a[2] } : null));
  // 24th January 2027 / 28 janvier / 23 de enero
  take(new RegExp(`(?<![\\d:/])(\\d{1,2})(?:st|nd|rd|th|er|\\.)?\\s*(?:of\\s+|de\\s+)?${W}(?![a-zàâäçéèêûü])(?:,?\\s*(?:de\\s+)?(20\\d\\d))?`, "gi"), (a) => (monthOf(a[2]) ? { y: a[3] ? +a[3] : null, m: monthOf(a[2]), d: +a[1] } : null));
  return { dates, rest };
}

/** The one date a text means, or "none" when it writes none, or null when it cannot be trusted. */
export function readDate(text: string, market: Market, published: string | null, today: string): string | "none" | null {
  const raw = rawDates(text, market);
  if (!raw) return null;
  if (!raw.dates.length) return "none";
  const weekdays = DAYS.filter(([re]) => re.test(text.replace(/friday night magic/gi, " "))).map(([, n]) => n);
  const years = [...text.matchAll(/\b(20[2-3]\d)\b/g)].map((a) => +a[1]);
  const found = new Set<string>();
  for (const r of raw.dates) {
    let day: string | null = null;
    if (r.y) {
      day = iso(r.y, r.m, r.d);
      if (!day || (weekdays.length && !weekdays.includes(new Date(ms(day)).getUTCDay()))) return null;
    } else {
      // No year: the first such day after the ticket went on sale, and soon after it, or it is last year's ticket.
      const pub = published?.slice(0, 10);
      if (!pub || !/^\d{4}-\d\d-\d\d$/.test(pub)) return null;
      const y = +pub.slice(0, 4);
      day = iso(y, r.m, r.d);
      if (!day) return null;
      if (ms(day) < ms(pub) - DAY) day = iso(y + 1, r.m, r.d);
      if (!day) return null;
      const named = weekdays.length > 0;
      if (named && !weekdays.includes(new Date(ms(day)).getUTCDay())) return null;
      if (ms(day) - ms(pub) > (named ? 240 : 120) * DAY) return null;
      if (years.length && !years.includes(+day.slice(0, 4))) return null;
    }
    found.add(day);
  }
  return found.size === 1 ? [...found][0] : null;
}

/** "18:30", or null when the text gives no clock time. The first time written is the start. */
export function readTime(text: string): string | null {
  const t = text.replace(/\b20\d\d[-/.]\d\d?[-/.]\d\d?\b/g, " ");
  const half = (a: string) => a.toLowerCase().startsWith("p");
  const found: [number, string][] = [];
  const add = (i: number, h: number, m: number) => { if (h <= 23 && m <= 59) found.push([i, `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`]); };
  for (const a of t.matchAll(/\b(\d{1,2})(?:[:.](\d\d))?\s*(a\.?m|p\.?m)\b/gi)) {
    const h = +a[1];
    if (h >= 1 && h <= 12) add(a.index, (h % 12) + (half(a[3]) ? 12 : 0), +(a[2] ?? 0));
  }
  if (!found.length) {
    // "6-9pm" was read above as 9pm's own; a 24-hour clock is only trusted from 10:00, or when it cannot be an evening "6:30".
    for (const a of t.matchAll(/\b(\d{1,2})(?::|h)(\d\d)(?::\d\d)?\b|\b(\d{1,2})h\b/gi)) {
      const h = +(a[1] ?? a[3]);
      if (h >= 10) add(a.index, h, +(a[2] ?? 0));
    }
  }
  found.sort((x, y) => x[0] - y[0]);
  const first = found[0]?.[1] ?? null;
  // A start before 8 in the morning is a typing mistake ("12:00 AM", "1:45 AM"): show the day without a time.
  return first && first >= "08:00" ? first : null;
}

export function readGame(title: string, extra: string): EventGame | null {
  const hits = (s: string) => (Object.keys(EVENT_GAMES) as EventGame[]).filter((g) => EVENT_GAMES[g].test(s));
  const inTitle = hits(title);
  if (inTitle.length) return inTitle.length === 1 ? inTitle[0] : null;
  const around = hits(extra);
  return around.length === 1 ? around[0] : null;
}

export function readKind(text: string): EventKind {
  if (/pre[- ]?release|pre[- ]?rift|avant-?premi|pre ?launch/i.test(text)) return "prerelease";
  if (/learn|teach|beginner|academy|d[ée]couverte|initiation|intro(duction)? to/i.test(text)) return "learn";
  if (/skirmish|championship|qualifier|\bcup\b|\brcq\b|regional|league challenge|challenge series|set champ|store champ|showdown series|nationals?|\d+k\b|road to/i.test(text)) return "competitive";
  if (/release (event|party|tournament|celebration)|launch (event|party)|release #?\d/i.test(text)) return "release";
  return "play";
}

/** The shop's own name for it, without the date, the time and the word Ticket, which the page shows on their own. */
export function cleanName(title: string, market: Market): string {
  const raw = rawDates(title, market);
  let s = (raw ?? { rest: title }).rest;
  s = s
    .replace(/\b\d{1,2}h(\d\d)?\s*(am|pm)\b/gi, " ")
    .replace(/\[[^\]\w]*@\s*noon\s*\]|\b\d{1,2}([:.]\d\d)?\s*uhr\b|\s[-–]\s*\d\d\/\d\d$/gi, " ")
    .replace(/\b\d{1,2}([:.]\d\d)?\s*(a\.?m|p\.?m)\b\.?/gi, " ")
    .replace(/\b\d{1,2}(:|h)\d\d(:\d\d)?\b|\b\d{1,2}h\b/gi, " ")
    .replace(/\b(turnier-)?tickets?\b|\| *event entry\b|\b(seat (reservation|registration)|entry( fee)?|(event |pre-?)registration|teilnahme)\b|^inscri(ção|ption)\b/gi, " ")
    .replace(new RegExp(`${WEEKDAY}[\\s,.–-]*\u0001|\u0001[\\s,(–-]*${WEEKDAY}(?![a-z])\\)?`, "gi"), " ")
    .replace(/\u0001/g, " ")
    .replace(/[([{]([\s@,|:/–—-]|\bor\b|\bat\b|\bstart\b)*[)\]}]/gi, " ")
    .replace(/\s*\$\s?\d+(\.\d\d)?(?![\d.]*k)\s*/gi, " ")
    .replace(/\s*([|·•@–—-]|\/\/|:)(\s*([|·•@–—-]|\/\/|:|,))+\s*/g, " | ")
    .replace(/\s+/g, " ")
    .replace(/^[\s|·•@,:–—/*-]+|[\s|·•@,:–—/*-]+$/g, "")
    .trim();
  s = s.replace(/^(\[?event[oi]?\]?)[\s:–-]+/i, "").replace(/\s+[.!]$|\s+[-–]\s*(\d{1,2}\s*)?\w?$|[\s;,–-]+(at|on|ab|am|um|à|uhr|start)$/i, "").replace(/[\s;,–-]+(at|on|ab|uhr)$/i, "").replace(/^night (?=riftbound|magic|pok|one piece|lorcana|commander|draft|modern|standard|pauper)/i, "")
    .replace(/\s*&$|\s*\|\s*events?$|\s+fee$/i, "").replace(/\bevent event\b/i, "Event").replace(/\s*\[\s*@[^\]]*\]/, "").replace(/\s@\s*\(/, " (").replace(/^([^[\]]+)\]\s*/, "$1: ").trim();
  return s.length >= 6 ? s : title.trim();
}

/** The events one listing sells tickets for. */
export function readEvents(l: EventListing, market: Market, today: string, horizonDays = 120): { game: EventGame; events: ShopEvent[] } | null {
  const title = l.title.replace(/[\u2010-\u2012]/g, "-").replace(/\s+/g, " ").trim();
  if (NEVER.test(title)) return null;
  // The box of packs a shop runs a prerelease with, sold to take home, is a product; VCG is the video game.
  if (/\b(pre-? ?(release|rift)|event) (kit|pack|box|bundle)s?\b(?!.*\b(ticket|entry|tournament)\b)|\b(VCG|VGC|VG)\b/i.test(title)) return null;
  const eventTitle = EVENTISH.test(title);
  const extra = `${l.collection.replace(/-/g, " ")} ${l.type ?? ""} ${Array.isArray(l.tags) ? l.tags.join(" ") : l.tags ?? ""}`;
  // No event word in the name: only on an events shelf, with no product word, and with a weekday or a clock time beside the date.
  const clock = (s: string) => readTime(s) !== null || DAYS.some(([re]) => re.test(s));
  if (!eventTitle && (PRODUCT.test(title) || !SHELF.test(extra) || !(clock(title) || l.variants.some((v) => clock(v.title))))) return null;
  if (/\b(booster (box|display|case)|elite trainer box|playmat|1\/144|1\/100)\b/i.test(title) && !/tournament|ticket|event|win[- ]a/i.test(title)) return null;
  const game = readGame(title, extra);
  if (!game || !PUBLISHED_GAMES.includes(game)) return null;
  if (game === "pokemon" && (/\bGO\b/.test(title) || /video ?game|switch/i.test(title))) return null;
  const published = l.published ?? null;
  const titleDate = readDate(title, market, published, today);
  const last = new Date(ms(today) + horizonDays * DAY).toISOString().slice(0, 10);
  const byKey = new Map<string, ShopEvent>();
  for (const v of l.variants) {
    if (NEVER.test(v.title)) continue;
    const plain = /^(default( title)?|ticket|general admission)$/i.test(v.title.trim());
    const own = plain ? "none" : readDate(v.title, market, published, today);
    if (own === null) continue;
    let date: string;
    if (own !== "none") {
      // A title that names another single day than its own option is a reused ticket: believe neither.
      if (titleDate && titleDate !== "none" && titleDate !== own) continue;
      date = own;
    } else {
      if (!titleDate || titleDate === "none") continue;
      date = titleDate;
    }
    if (date < today || date > last) continue;
    const time = (plain ? null : readTime(v.title)) ?? readTime(title);
    const n = Number(v.price);
    const kind = readKind(`${title} ${plain ? "" : v.title}`);
    // A prerelease at 0 is paid at the counter, not free.
    const price = Number.isFinite(n) && v.price !== null && (n > 0 || (n === 0 && kind !== "prerelease")) ? n : null;
    // One ticket page for several different events ("Special Tournaments: Nexus Cup (20 Feb)"): say which.
    const which = plain || !/pre[- ]?r(ift|elease)|cup|skirmish|championship|draft|release|sealed|commander|modern|standard|qualifier/i.test(v.title) ? "" : cleanName(v.title, market);
    const name = which && !cleanName(title, market).toLowerCase().includes(which.toLowerCase()) ? `${cleanName(title, market)}: ${which}` : cleanName(title, market);
    const key = `${date} ${time ?? ""}`;
    const had = byKey.get(key);
    if (had) {
      if (price !== null && had.price !== null && price !== had.price) { had.from = true; had.price = Math.min(price, had.price); }
      had.open ||= v.available;
    } else byKey.set(key, { date, time, name, kind, price, from: false, open: v.available });
  }
  const events = [...byKey.values()].sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
  return events.length ? { game, events } : null;
}
