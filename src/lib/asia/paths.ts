import type { AsiaLang } from "./catalog";
import { ASIA_LANGS, asiaBox, ASIA_GAMES } from "./catalog";
import { boxesIn, hasLocalPrice } from "./data";

// Addresses of the Japanese, Korean and Chinese pages: the English address with /ja, /zh or /ko in front (DECISIONS.md, 2026-12-29). Frozen.

/** Google is asked to list them only after its read of 24 January 2027 (agreed with the search work); every other engine may from day one. */
export const ASIA_IN_GOOGLE = false;

export const HREFLANG: Record<AsiaLang, string> = { ja: "ja", zh: "zh-Hans", ko: "ko" };

/** Does this English address have a page people should land on in that language? */
export function asiaHas(lang: AsiaLang, en: string): boolean {
  if (en === "/") return boxesIn(lang).length > 0;
  const g = /^\/games\/([\w-]+)$/.exec(en);
  if (g) {
    const game = ASIA_GAMES.find((x) => x.slug === g[1]);
    return !!game && boxesIn(lang, game.line).length > 0;
  }
  const c = /^\/card\/([\w-]+)$/.exec(en);
  return !!c && !!asiaBox(c[1]) && hasLocalPrice(c[1], lang);
}
export const asiaPath = (lang: AsiaLang, en: string) => (en === "/" ? `/${lang}` : `/${lang}${en}`);

/** hreflang both ways, only between pages that exist. Empty when no language has the page, so an English page without twins says nothing. */
export function asiaLanguages(en: string): Record<string, string> {
  const l = ASIA_LANGS.filter((x) => asiaHas(x, en));
  if (!l.length) return {};
  return { "x-default": en, en, ...Object.fromEntries(l.map((x) => [HREFLANG[x], asiaPath(x, en)])) };
}
/** To spread into an English page's `alternates`. */
export const asiaAlternates = (en: string): { languages?: Record<string, string> } => {
  const languages = asiaLanguages(en);
  return Object.keys(languages).length ? { languages } : {};
};
