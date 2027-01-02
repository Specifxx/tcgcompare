import { ebayBoxSearchUrl, ebaySearchUrl, goHref } from "@/lib/affiliate";
import { productBySlug } from "@/lib/data";
import { escapeHtml as h } from "@/lib/html";
import { SITE_URL } from "@/lib/site";
import { shortName } from "@/lib/names";
import { ASIA_LANGS, CN_BOXES, asiaBox, asiaGame, ASIA_BOXES, ASIA_GAMES, type AsiaBox, type AsiaLang } from "./catalog";
import { boxesIn, cnRows, englishBoxes, gamesIn, groupsFor, lastRead, photoOf, tcgplayerOf, type Group, type ShopPrice } from "./data";
import { ASIA_IN_GOOGLE, HREFLANG, asiaHas, asiaLanguages, asiaPath } from "./paths";
import { ASIA_CSS } from "./css";
import { WORDS, asiaMoney } from "./words";

// The Japanese, Korean and Chinese pages, written as whole HTML documents (DECISIONS.md, 2026-12-29): the English app has one root layout
// with lang="en" and its own header, scripts and pop-ups, and none of that belongs on these. No script runs here but page counting.

const MARKET: Record<AsiaLang, string> = { ja: "JP", ko: "KR", zh: "CN" };
const page200 = { "Content-Type": "text/html; charset=utf-8" };

function doc(lang: AsiaLang, en: string, o: { title: string; desc: string; body: string; listed: boolean; ld?: object[]; image?: string | null }): Response {
  const w = WORDS[lang];
  const url = SITE_URL + asiaPath(lang, en);
  const robots = !o.listed ? `<meta name="robots" content="noindex,follow">` : `<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">${ASIA_IN_GOOGLE ? "" : `<meta name="googlebot" content="none">`}`;
  const alt = o.listed ? Object.entries(asiaLanguages(en)).map(([k, v]) => `<link rel="alternate" hreflang="${k}" href="${h(SITE_URL + (v === "/" ? "/" : v))}">`).join("") : "";
  const langs = [...ASIA_LANGS.map((l) => ({ l: HREFLANG[l], t: WORDS[l].name, href: asiaHas(l, en) ? asiaPath(l, en) : `/${l}`, on: l === lang })), { l: "en", t: "English", href: en, on: false }];
  const html = `<!DOCTYPE html><html lang="${w.html}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(o.title)}</title><meta name="description" content="${h(o.desc)}">${robots}<link rel="canonical" href="${h(url)}">${alt}<meta property="og:type" content="website"><meta property="og:site_name" content="TCG Prices"><meta property="og:locale" content="${{ ja: "ja_JP", ko: "ko_KR", zh: "zh_CN" }[lang]}"><meta property="og:url" content="${h(url)}"><meta property="og:title" content="${h(o.title)}"><meta property="og:description" content="${h(o.desc)}">${o.image ? `<meta property="og:image" content="${h(o.image)}">` : ""}<meta name="theme-color" content="#ffffff"><link rel="icon" href="/icon.svg" type="image/svg+xml"><style>${ASIA_CSS}</style>${(o.ld ?? []).map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("")}</head><body>
<header><div class="w hd"><a class="logo" href="/${lang}"><img src="/icon.svg" alt="TCG Prices" width="28" height="28"><b>TCG Prices</b><span>${h(w.tagline)}</span></a><nav class="lg">${langs.map((x) => `<a href="${h(x.href)}" hreflang="${x.l}" lang="${x.l}"${x.on ? ' aria-current="true"' : ""}>${x.t}</a>`).join("")}</nav></div></header>
<main class="w">${o.body}</main>
<footer><div class="w"><p>${h(w.adNote)}</p><p>${h(w.disclaimer)}</p><p><a href="/${lang}">${h(w.home)}</a> · <a href="/about" hreflang="en">${h(w.about)}</a></p></div></footer>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}</script><script>(function(){var A=["pointerdown","pointermove","mousemove","touchstart","wheel","keydown","click"],K="va-human",S;try{S=sessionStorage}catch(e){}function go(){A.forEach(function(a){removeEventListener(a,act,true)});try{S.setItem(K,"1")}catch(e){}var s=document.createElement("script");s.defer=true;s.src="/_vercel/insights/script.js";document.head.appendChild(s)}function act(e){if(e.isTrusted)go()}var k;try{k=S.getItem(K)}catch(e){}if(k==="1")go();else A.forEach(function(a){addEventListener(a,act,{capture:true,passive:true})})})()</script></body></html>`;
  return new Response(html, { headers: page200 });
}

const img = (src: string | null, fallback: string | null, alt: string, size: number, eager = false) =>
  src ? `<img src="${h(src)}" alt="${h(alt)}" width="${size}" height="${size}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer"${fallback ? ` onerror="this.onerror=null;this.src='${h(fallback)}'"` : ""}>` : "";
const shopName = (r: ShopPrice, lang: AsiaLang) => r.s.local?.[lang] ?? r.s.name;
const cheapest = (g: Group): ShopPrice | undefined => g.live[0];
const dayOf = (lang: AsiaLang, iso: string) => WORDS[lang].day(iso ? new Date(iso) : new Date());
const faq = (lang: AsiaLang) => `<section><h2>${h(WORDS[lang].faq)}</h2><div class="qa">${WORDS[lang].qa.map(([q, a]) => `<h3>${h(q)}</h3><p>${h(a)}</p>`).join("")}</div></section>`;
const crumbs = (items: [string, string | null][]) => `<nav class="bc">${items.map(([t, u]) => (u ? `<a href="${h(u)}">${h(t)}</a>` : `<span>${h(t)}</span>`)).join("<i>/</i>")}</nav>`;
const crumbLd = (items: [string, string][]) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, u], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_URL + u })) });

/** The eBay search for a box. In Japanese it asks for the printed language TCGplayer's row is about, from 60% of that price up. */
function ebayFor(b: AsiaBox, lang: AsiaLang): { url: string; sub: string } {
  const w = WORDS[lang];
  const game = { op: "one piece", fw: "dragon ball fusion world", gun: "gundam card game", pkj: "pokemon" }[b.line];
  const en = shortName(productBySlug(b.slug)!.name);
  const t = tcgplayerOf(b);
  if (lang === "ja" && t) return { url: ebayBoxSearchUrl(b.line === "pkj" ? `pokemon japanese ${en}` : `${game} english booster box ${b.code}`, t.cents && t.cents * 0.6), sub: w.ebayEd!(w.edition[t.edition]) };
  return { url: ebaySearchUrl(b.line === "pkj" ? `pokemon japanese ${en} ${b.code}` : `${game} japanese booster box ${b.code}`, "US"), sub: w.ebaySub };
}

const paidLink = (o: { url: string; source: string }, lang: AsiaLang, pid: number, page: string, inner: string, cls = "") =>
  `<a${cls ? ` class="${cls}"` : ""} rel="sponsored nofollow noopener" target="_blank" href="${h(goHref({ ...o, market: MARKET[lang] }, pid, page))}">${inner}</a>`;

/** Japanese pages: eBay and TCGplayer under every box, beside the shops' price (owner, 2026-12-29: "focus on ebay and tcgplayer for japan"). */
function abroad(b: AsiaBox, lang: AsiaLang, page: string): string {
  const w = WORDS[lang];
  const t = tcgplayerOf(b);
  if (lang !== "ja" || !t) return "";
  return `<p class="by"><small><i class="ad">${h(w.ad)}</i> ${h(`${w.abroad}・${w.edition[t.edition]}`)}</small>${paidLink({ url: ebayFor(b, lang).url, source: "ebay" }, lang, t.id, page, `eBay<span>${h(w.checkPrice)}</span>`)}${paidLink({ url: t.url, source: "tcgplayer" }, lang, t.id, page, `TCGplayer<span>${h(t.cents ? asiaMoney(lang, t.cents, "USD") : w.checkPrice)}</span>`)}</p>`;
}

const abroadNote = (lang: AsiaLang) => (WORDS[lang].abroadNote ? `<p class="note">${h(WORDS[lang].abroadNote!)}</p>` : "");

/** English Pokémon boxes, which shops in Japan rarely stock: TCGplayer's price and eBay, a row each. */
function englishTable(lang: AsiaLang, page: string): string {
  const w = WORDS[lang];
  const list = w.enTitle ? englishBoxes() : [];
  if (list.length < 3) return "";
  return `<section><h2>${h(w.enTitle!)}</h2><p class="lead">${h(w.enLead!)}</p><table class="en"><tbody>${list
    .map(({ p, cents }) => `<tr><td><a href="/card/${h(p.slug)}" hreflang="en" lang="en"><b>${h(shortName(p.name))}</b></a><small><i class="ad">${h(w.ad)}</i> ${h(w.edition.en)}</small></td><td class="p"><b>${h(asiaMoney(lang, cents, "USD"))}</b><span class="mk">TCGplayer ${h(w.marketPrice)}</span></td><td class="g">${paidLink({ url: ebayBoxSearchUrl(`pokemon english ${shortName(p.name)}`, cents * 0.6), source: "ebay" }, lang, p.id, page, "eBay", "btn")}${paidLink({ url: p.tcgUrl!, source: "tcgplayer" }, lang, p.id, page, "TCGplayer", "btn")}</td></tr>`)
    .join("")}</tbody></table></section>`;
}

function tile(b: AsiaBox, lang: AsiaLang, page = `${lang}-tile`): string {
  const w = WORDS[lang];
  const gs = groupsFor(b.slug, lang).filter((g) => g.live.length);
  const ph = photoOf(b, groupsFor(b.slug, lang));
  const lines = gs.slice(0, 2).map((g) => `<span class="pr">${gs.length > 1 && lang === "ko" ? `<small>${h(w.edition[g.edition])}</small>` : ""}<b>${h(asiaMoney(lang, cheapest(g)!.price, g.currency))}</b></span>`).join("");
  const shops = new Set(gs.flatMap((g) => g.live.map((r) => r.shop))).size;
  return `<div class="tc"><a class="t" href="${asiaPath(lang, `/card/${b.slug}`)}"><span class="pl">${img(ph.src, ph.fallback, `${w.boxName(b)} ${b.code}`, 200)}</span><span class="nm">${h(w.boxName(b))} ${h(w.box)}</span><span class="cd">${h(b.code)}</span>${lines}<span class="mu">${h(w.shopsN(shops))}</span></a>${abroad(b, lang, page)}</div>`;
}

/** The sentence every page opens with: box, price, shop, country and day. */
function leadOf(b: AsiaBox, lang: AsiaLang, groups: Group[]): string {
  const w = WORDS[lang];
  const g = asiaGame(b.line)[lang];
  const live = groups.filter((x) => x.live.length);
  if (!live.length) return w.leadNone({ day: dayOf(lang, lastRead()), what: w.what(g, w.boxName(b), b.code, "") });
  // One sentence a group, two at most.
  return live
    .slice(0, 2)
    .map((x) => {
      const r = cheapest(x)!;
      return w.lead({ day: dayOf(lang, r.seen), what: w.what(g, w.boxName(b), b.code, w.edition[x.edition]), price: asiaMoney(lang, r.price, x.currency), shop: shopName(r, lang), country: w.country[r.s.country], shops: x.live.length });
    })
    .join(lang === "ko" ? " " : "");
}

function rowsHtml(b: AsiaBox, lang: AsiaLang, g: Group, pid: number, page: string): string {
  const w = WORDS[lang];
  return g.rows
    .map((r, i) => {
      const best = r.stock && i === 0 && g.live.length > 1;
      const ship = lang === "zh" ? (r.s.shipsCN ? w.shipsCN : r.shop === "cardotaku" ? w.askShip : "") : "";
      return `<tr${r.stock ? "" : ' class="off"'}><td><b>${h(shopName(r, lang))}</b><small>${h([w.country[r.s.country], r.stock ? w.inStock : w.soldOut, w.readOn(dayOf(lang, r.seen))].join(" · "))}${ship ? `<br><em>${h(ship)}</em>` : ""}</small></td><td class="p"><b>${h(asiaMoney(lang, r.price, g.currency))}</b>${best ? `<span class="best">${h(w.best)}</span>` : ""}</td><td class="g"><a class="btn${r.stock ? "" : " q"}" rel="nofollow noopener" target="_blank" href="${h(goHref({ url: r.url, source: r.shop, market: MARKET[lang] }, pid, page, { pos: i + 1 }))}">${h(w.see)}</a></td></tr>`;
    })
    .join("");
}

function paidRows(b: AsiaBox, lang: AsiaLang, pid: number, page: string): string {
  const w = WORDS[lang];
  const eb = ebayFor(b, lang);
  const row = (name: string, sub: string, price: string, url: string, source: string) =>
    `<tr><td><b>${name}</b><small><i class="ad">${h(w.ad)}</i> ${h(sub)}</small></td><td class="p">${price}</td><td class="g"><a class="btn" rel="sponsored nofollow noopener" target="_blank" href="${h(goHref({ url, source, market: MARKET[lang] }, pid, page))}">${h(w.see)}</a></td></tr>`;
  let out = row("eBay", eb.sub, `<span class="mu">${h(w.checkPrice)}</span>`, eb.url, "ebay");
  // TCGplayer does not ship to mainland China, so Chinese readers are not sent there.
  const t = lang === "zh" ? null : tcgplayerOf(b);
  if (t) out += row("TCGplayer", w.tcgSub(w.edition[t.edition]), t.cents ? `<b>${h(asiaMoney(lang, t.cents, "USD"))}</b><span class="mk">${h(w.marketPrice)}</span>` : `<span class="mu">${h(w.checkPrice)}</span>`, t.url, "tcgplayer");
  return out;
}

export function cardPage(lang: AsiaLang, slug: string): Response | null {
  const b = asiaBox(slug);
  const p = b && productBySlug(b.slug);
  if (!b || !p) return null;
  const w = WORDS[lang];
  const groups = groupsFor(slug, lang);
  const live = groups.filter((g) => g.live.length);
  const game = asiaGame(b.line);
  const name = w.boxName(b);
  const lead = leadOf(b, lang, groups);
  const ph = photoOf(b, groups);
  const page = `${lang}-card`;
  const multi = groups.length > 1;
  const head = `<thead><tr><th>${h(w.shop)}</th><th class="p">${h(w.price)}</th><th></th></tr></thead>`;
  const tables = groups.length
    ? groups.map((g, i) => `${multi ? `<h2 class="gh">${h(w.edition[g.edition])}${lang === "zh" ? ` · ${{ JPY: "日元", USD: "美元", KRW: "韩元", CAD: "加元" }[g.currency]}` : ""}</h2>` : ""}<table>${head}<tbody>${i === 0 ? paidRows(b, lang, p.id, page) : ""}${rowsHtml(b, lang, g, p.id, page)}</tbody></table>`).join("")
    : `<table>${head}<tbody>${paidRows(b, lang, p.id, page)}</tbody></table>`;
  const facts: [string, string][] = [[w.game, game[lang]], [w.code, b.code], ...(b.out ? ([[w.release, w.day(new Date(`${b.out}T03:00:00Z`))]] as [string, string][]) : []), [w.english, shortName(p.name)]];
  const others = boxesIn(lang, b.line).filter((x) => x.slug !== slug).slice(0, 6);
  const gameHref = asiaHas(lang, `/games/${game.slug}`) ? asiaPath(lang, `/games/${game.slug}`) : `/${lang}`;
  const main = live[0];
  const ld: object[] = [crumbLd([[w.home, `/${lang}`], [game[lang], gameHref], [name, asiaPath(lang, `/card/${slug}`)]])];
  if (main)
    ld.push({ "@context": "https://schema.org", "@type": "Product", name: `${name} ${w.box} (${b.code})`, inLanguage: w.html, ...(ph.src ? { image: ph.src } : {}), category: game[lang], offers: { "@type": "AggregateOffer", priceCurrency: main.currency, lowPrice: ["JPY", "KRW"].includes(main.currency) ? main.live[0].price : main.live[0].price / 100, highPrice: ["JPY", "KRW"].includes(main.currency) ? main.live.at(-1)!.price : main.live.at(-1)!.price / 100, offerCount: main.live.length, availability: "https://schema.org/InStock" } });
  const body = `${crumbs([[w.home, `/${lang}`], [game[lang], gameHref], [name, null]])}
<div class="pd"><div class="ph">${img(ph.src, ph.fallback, `${name} ${w.box}`, 360, true)}</div><div><h1>${h(w.cardH1(name))}</h1><p class="lead">${h(lead)}</p>${tables}<p class="note">${h(w.shipNote)}</p>${abroadNote(lang)}</div></div>
<section><h2>${h(w.facts)}</h2><dl>${facts.map(([k, v]) => `<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join("")}</dl></section>
<a class="ww" href="/card/${h(slug)}" hreflang="en"><b>${h(w.worldPrices)}</b><span>${h(w.worldPricesSub)}</span></a>
${others.length ? `<section><h2>${h(w.otherBoxes(game[lang]))}</h2><div class="gr">${others.map((x) => tile(x, lang)).join("")}</div><p><a class="all" href="${h(gameHref)}">${h(w.allOf(game[lang]))}</a></p></section>` : ""}`;
  return doc(lang, `/card/${slug}`, { title: w.cardTitle(game[lang], name, b.code), desc: w.cardDesc(game[lang], name, b.code, lead).slice(0, 220), body, listed: live.length > 0, ld, image: ph.src });
}

export function gamePage(lang: AsiaLang, slug: string): Response | null {
  const game = ASIA_GAMES.find((g) => g.slug === slug);
  if (!game) return null;
  const w = WORDS[lang];
  const live = boxesIn(lang, game.line);
  const none = ASIA_BOXES.filter((b) => b.line === game.line && !live.includes(b) && productBySlug(b.slug));
  const first = live[0];
  const body = `${crumbs([[w.home, `/${lang}`], [game[lang], null]])}<h1>${h(w.gameH1(game[lang]))}</h1><p class="lead">${h(first ? leadOf(first, lang, groupsFor(first.slug, lang)) : w.gameDesc(game[lang], 0))}</p>
${live.length ? `<div class="gr">${live.map((b) => tile(b, lang, `${lang}-game`)).join("")}</div>` : ""}<p class="note">${h(w.shipNote)}</p>${abroadNote(lang)}${game.line === "pkj" ? englishTable(lang, `${lang}-game-en`) : ""}
${none.length ? `<section><h2>${h(w.soldOutBoxes)}</h2><p class="ch">${none.map((b) => `<a href="${asiaPath(lang, `/card/${b.slug}`)}">${h(w.boxName(b))}<small>${h(b.code)}</small></a>`).join("")}</p></section>` : ""}
<a class="ww" href="/games/${slug}" hreflang="en"><b>${h(w.worldPrices)}</b><span>${h(w.worldPricesSub)}</span></a>${faq(lang)}`;
  return doc(lang, `/games/${slug}`, { title: w.gameTitle(game[lang]), desc: w.gameDesc(game[lang], live.length), body, listed: live.length > 0, ld: [crumbLd([[w.home, `/${lang}`], [game[lang], asiaPath(lang, `/games/${slug}`)]])], image: first ? photoOf(first, groupsFor(first.slug, lang)).src : null });
}

function cnTable(): string {
  const w = WORDS.zh;
  const rows = CN_BOXES.map((c) => ({ c, r: cnRows(c.id) })).filter((x) => x.r.length);
  if (!rows.length) return "";
  return `<section><h2>${h(w.cnTitle!)}</h2><p class="lead">${h(w.cnLead!)}</p><table><thead><tr><th>${h(w.shop)}</th><th class="p">${h(w.price)}</th><th></th></tr></thead><tbody>${rows
    .flatMap(({ c, r }) => r.map((x) => `<tr><td><b>${h(c.zh)}</b> <span class="cd">${h(c.code)}</span><small>${h(`${shopName(x, "zh")} · ${w.country[x.s.country]} · ${w.readOn(dayOf("zh", x.seen))}`)}</small></td><td class="p"><b>${h(asiaMoney("zh", x.price, x.s.currency))}</b></td><td class="g"><a class="btn" rel="nofollow noopener" target="_blank" href="${h(goHref({ url: x.url, source: x.shop, market: "CN" }, undefined, "zh-home"))}">${h(w.see)}</a></td></tr>`))
    .join("")}</tbody></table></section>`;
}

export function homePage(lang: AsiaLang): Response {
  const w = WORDS[lang];
  const all = boxesIn(lang);
  const shops = new Set(all.flatMap((b) => groupsFor(b.slug, lang).flatMap((g) => g.live.map((r) => r.shop)))).size;
  const games = gamesIn(lang);
  const sections = games
    .map((g) => {
      const list = boxesIn(lang, g.line);
      return `<section><h2><a href="${asiaPath(lang, `/games/${g.slug}`)}">${h(g[lang])}</a></h2><div class="gr">${list.slice(0, 10).map((b) => tile(b, lang, `${lang}-home`)).join("")}</div>${list.length > 10 ? `<p><a class="all" href="${asiaPath(lang, `/games/${g.slug}`)}">${h(w.allOf(g[lang]))}</a></p>` : ""}</section>${g.line === "pkj" ? englishTable(lang, `${lang}-home-en`) : ""}`;
    })
    .join("");
  const body = `<h1>${h(w.homeH1)}</h1><p class="lead">${h(w.leadHome({ day: dayOf(lang, lastRead()), boxes: all.length, shops }))}${all[0] ? `${lang === "ko" ? " " : ""}${h(leadOf(all[0], lang, groupsFor(all[0].slug, lang).slice(0, 1)))}` : ""}</p>${games.length > 1 ? `<p class="ch">${games.map((g) => `<a href="${asiaPath(lang, `/games/${g.slug}`)}">${h(g[lang])}</a>`).join("")}</p>` : ""}${sections}${lang === "zh" ? cnTable() : ""}<p class="note">${h(w.shipNote)}</p>${abroadNote(lang)}<a class="ww" href="/" hreflang="en"><b>${h(w.worldPrices)}</b><span>${h(w.worldPricesSub)}</span></a>${faq(lang)}`;
  return doc(lang, "/", { title: w.homeTitle, desc: w.homeDesc, body, listed: all.length > 0, ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: "TCG Prices", url: `${SITE_URL}/${lang}`, inLanguage: w.html }], image: all[0] ? photoOf(all[0], groupsFor(all[0].slug, lang)).src : null });
}

/** /sitemap-asia.xml: every page with a shop price today, its twins beside it. lastmod is the day the shops were last read. */
/** Every Japanese, Korean and Chinese page that exists today: the sitemap's list, and what IndexNow is told (scripts/indexnow-submit.ts). */
export const asiaPages = () =>
  ASIA_LANGS.flatMap((l) => ["/", ...gamesIn(l).map((g) => `/games/${g.slug}`), ...boxesIn(l).map((b) => `/card/${b.slug}`)].filter((en) => asiaHas(l, en)).map((en) => ({ l, en })));
export function asiaSitemap(): string {
  const day = lastRead().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${asiaPages()
    .map(({ l, en }) => `<url><loc>${h(SITE_URL + asiaPath(l, en))}</loc>${day ? `<lastmod>${day}</lastmod>` : ""}${Object.entries(asiaLanguages(en)).map(([k, v]) => `<xhtml:link rel="alternate" hreflang="${k}" href="${h(SITE_URL + v)}"/>`).join("")}</url>`)
    .join("\n")}</urlset>\n`;
}
/** Not one of our addresses: a plain 404 in the reader's language, one link home. */
export function missingPage(lang: AsiaLang): Response {
  const w = WORDS[lang];
  const r = doc(lang, "/", { title: "404 | TCG Prices", desc: "", body: `<h1>404</h1><p class="lead"><a href="/${lang}">${h(w.home)}</a></p>`, listed: false });
  return new Response(r.body, { status: 404, headers: page200 });
}
