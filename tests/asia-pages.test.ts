import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import { matchBox, matchCn } from "../src/lib/asia/match";
import { cafe24, ochanoko, shopify } from "../src/lib/asia/parse";
import { vetRows, type AsiaRow } from "../src/lib/asia/rows";
import { setAsiaFile } from "../src/lib/asia/data";
import { ASIA_BOXES } from "../src/lib/asia/catalog";
import { ASIA_SHOPS } from "../src/lib/asia/shops";
import { asiaAlternates } from "../src/lib/asia/paths";
import { asiaVerdict } from "../src/lib/asia/verdict";
import { pages as indexNowPages } from "../scripts/indexnow-submit";
import robots from "../src/app/robots";
import { GET as llmsTxt } from "../src/app/llms.txt/route";
import { asiaSitemap, cardPage, gamePage, homePage } from "../src/lib/asia/render";
import { productBySlug } from "../src/lib/data";

const read = (f: string) => fs.readFileSync(f, "utf8");
const slug = (t: string, o: Parameters<typeof matchBox>[1]) => matchBox(t, o)?.box.slug ?? null;

test("real shop titles land on their own box, and everything else on none", () => {
  const pk = { line: "pkj", edition: "ja" } as const;
  assert.equal(slug("ハイクラスパック「MEGAドリームex」(M2a)《未開封BOX》", pk), "mega-dream-ex-booster-box");
  assert.equal(slug("拡張パック「ハドウシーカー」(M7)《未開封BOX》", pk), "aura-seeker-booster-box");
  for (const t of [
    "【状態A-】拡張パック「ハドウシーカー」(M7)《未開封BOX》",
    "拡張パック「サイバージャッジ」(SV5M)《未開封カートン》",
    "拡張パック「30th CELEBRATION」中国語版《未開封BOX》",
    "拡張パックデラックス「ホワイトフレア」(SV11W)《未開封BOX》",
    "拡張パック メガシンフォニア ポケモンセンターセット《未開封BOX》",
  ])
    assert.equal(slug(t, pk), null, t);
  const kr = { line: "pkj", edition: null } as const;
  assert.deepEqual([matchBox("[JP] 메가 심포니아 Box", kr)?.box.slug, matchBox("[JP] 메가 심포니아 Box", kr)?.edition], ["mega-symphonia-booster-box", "ja"]);
  assert.equal(slug("[CN] 블랙 볼트 (Box)", kr), null);
  assert.equal(slug("[EN] 델타 레인 부스터 번들", kr), null);
  assert.equal(slug("원피스 카드게임 OP-13 Carrying on His Will 부스터 박스 (영문판)", { line: "op", edition: null }), null);
  assert.equal(matchCn("[CN]포켓몬 젬팩 Vol.7 (Box)"), "cbb7c");
  assert.equal(matchCn("[JP] 151 Box"), null);
});

test("the shop readers take name, price, stock and address from the shops' own pages", () => {
  const a = ochanoko(read("tests/fixtures/asia/ochanoko.html"), "https://www.cardshop-shinsoku.jp");
  const b = cafe24(read("tests/fixtures/asia/cafe24.html"), "https://tcg24.co.kr");
  for (const l of [...a, ...b]) assert.ok(l.title && l.price > 1000 && l.url.startsWith("https://"), JSON.stringify(l));
  assert.equal(a.length, 3);
  assert.equal(b.length, 3);
  assert.deepEqual(shopify({} as never, "https://x.test", true), []);
});

test("every box is a product of ours, and there are few enough pages to be read", () => {
  for (const b of ASIA_BOXES) assert.ok(productBySlug(b.slug), b.slug);
  assert.ok(ASIA_BOXES.length + 5 <= 55);
});

const NOW = new Date().toISOString();
const row = (o: Partial<AsiaRow>): AsiaRow => ({ slug: "mega-dream-ex-booster-box", ed: "ja", shop: "shinsoku", price: 12000, stock: true, url: "https://www.cardshop-shinsoku.jp/product/1", title: "x", ...o });
const seen = Object.fromEntries(ASIA_SHOPS.map((s) => [s.key, NOW]));

test("a price that cannot be a sealed box is refused", () => {
  const { rows } = vetRows([row({}), row({ slug: "aura-seeker-booster-box", price: 600 })]);
  assert.deepEqual(rows.map((r) => r.price), [12000]);
});

test("the pages: language, own price first sentence, ads on top but never the cheapest, no conversion, hidden from Google alone", async () => {
  setAsiaFile({ at: NOW, seen, stopped: {}, rows: [row({}), row({ shop: "torecaace", price: 11000, url: "https://www.toreca-ace.com/view/item/1" }), row({ shop: "decodeco", price: 138000, url: "https://deckodecko.com/product/1" }), row({ shop: "cardotaku", price: 28000, url: "https://www.cardotaku.com/products/1" })] });
  const s = "mega-dream-ex-booster-box";
  const ja = await cardPage("ja", s)!.text();
  assert.match(ja, /<html lang="ja">/);
  assert.match(ja, /<\/h1><p class="lead">[^<]*トレカエースの11,000円/);
  assert.match(ja, /<meta name="robots" content="index,follow[^>]*><meta name="googlebot" content="noindex,follow">/);
  assert.match(ja, new RegExp(`<link rel="canonical" href="https://tcgprices.app/ja/card/${s}">`));
  for (const l of ["ja", "ko", "zh-Hans", "en", "x-default"]) assert.match(ja, new RegExp(`hreflang="${l}"`));
  const body = ja.slice(ja.indexOf("<table>"));
  assert.ok(body.indexOf("eBay") < body.indexOf("TCGplayer") && body.indexOf("TCGplayer") < body.indexOf("11,000円"));
  assert.equal((ja.match(/class="best"/g) ?? []).length, 1);
  assert.ok(body.indexOf('class="best"') > body.indexOf("11,000円"));
  assert.equal((ja.match(/rel="sponsored/g) ?? []).length, 2);
  assert.doesNotMatch(ja, /₩|138,000|28,000/);
  assert.match(ja, /"lowPrice":11000,"highPrice":12000,"offerCount":2/);
  // Japan: eBay and TCGplayer sit under every box and ask for the same printed language, eBay from 60% of TCGplayer's price up.
  const home = await homePage("ja").text();
  const by = home.slice(home.indexOf('class="by"'), home.indexOf("</p>", home.indexOf('class="by"')));
  assert.ok(by.includes("広告") && by.indexOf("eBay") < by.indexOf("TCGplayer") && by.includes("日本語版"));
  assert.match(decodeURIComponent(by), /ebay\.com\/sch\/261044\/i\.html\?_nkw=pokemon%20japanese[^"]*_udlo=\d+/);
  assert.match(home, /英語版ポケモンカードBOX/);
  assert.equal((home.match(/rel="sponsored/g) ?? []).length, 2 + 2 * (home.match(/ lang="en"><b>/g) ?? []).length);
  assert.doesNotMatch(await homePage("ko").text(), /class="by"/);
  const zh = await cardPage("zh", s)!.text();
  assert.doesNotMatch(zh.slice(zh.indexOf("<main")), /TCGplayer/); // it does not ship to mainland China
  assert.match(zh, /<html lang="zh-Hans">/);
  assert.match(await cardPage("ko", s)!.text(), /138,000원/);
  // No stock: open to people, listed nowhere, no twins.
  const none = await cardPage("ja", "aura-seeker-booster-box")!.text();
  assert.match(none, /<meta name="robots" content="noindex,follow">/);
  assert.doesNotMatch(none, /rel="alternate"/);
  assert.equal(cardPage("ja", "not-a-box"), null);
  assert.equal(gamePage("ja", "magic"), null);
  assert.match(await homePage("ja").text(), /11,000円/);
  const sm = asiaSitemap();
  assert.equal((sm.match(/<loc>/g) ?? []).length, 9); // home, game and box in three languages
  assert.deepEqual(asiaAlternates("/card/aura-seeker-booster-box"), {});
  assert.equal(asiaAlternates(`/card/${s}`).languages!.ko, `/ko/card/${s}`);
  // The other engines are told of each once, and assistants find the languages in llms.txt.
  const told = indexNowPages();
  for (const u of [`/ja/card/${s}`, "/ko", "/zh"]) assert.equal(told.filter((x) => x.url === `https://tcgprices.app${u}` && typeof x.is === "string").length, 1, u);
  const llms = await llmsTxt().text();
  for (const l of ["ja", "ko", "zh"]) assert.ok(llms.includes(`](https://tcgprices.app/${l})`), l);
  assert.ok((robots().sitemap as string[]).includes("https://tcgprices.app/sitemap-asia.xml"));
  // A shop not read for three days disappears.
  setAsiaFile({ at: NOW, seen: { ...seen, torecaace: new Date(Date.now() - 80 * 3_600_000).toISOString() }, stopped: {}, rows: [row({ shop: "torecaace", price: 11000 })] });
  assert.match(await cardPage("ja", s)!.text(), /content="noindex,follow">/);
  assert.equal(indexNowPages().filter((x) => /\/(ja|ko|zh)(\/|$)/.test(new URL(x.url).pathname)).length, 0);
  assert.doesNotMatch(await llmsTxt().text(), /Other languages/);
  setAsiaFile(null);
});

test("kept by the CDN, reachable through /go, read once a day and watched", () => {
  const cfg = read("next.config.js");
  for (const p of ["/:lang(ja|zh|ko)", "/:lang(ja|zh|ko)/games/:slug", "/:lang(ja|zh|ko)/card/:slug", "/sitemap-asia.xml"]) assert.ok(cfg.includes(`"${p}"`), p);
  assert.match(read("src/app/go/route.ts"), /\.\.\.ASIA_SHOPS/);
  const wf = read(".github/workflows/refresh-prices.yml");
  assert.ok(wf.indexOf("scripts/asia-import.ts") > 0 && wf.indexOf("scripts/asia-import.ts") < wf.indexOf("Commit data (this commit"));
  assert.match(read("scripts/asia-import.ts"), /polite-http/);
  const f = { at: NOW, seen, stopped: {}, rows: [row({})] };
  assert.equal(asiaVerdict(f, Date.now()).status, "ok");
  assert.equal(asiaVerdict({ ...f, seen: { ...seen, tcgbox: "" } }, Date.now()).status, "warn");
  assert.equal(asiaVerdict(f, Date.now() + 50 * 3_600_000).status, "fail");
});
