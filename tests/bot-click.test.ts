import { test } from "node:test";
import assert from "node:assert/strict";
import { looksLikeBot, stripAffiliateParams, suspectClick, untagReason } from "../src/lib/bot-click";
import { GET, HEAD } from "../src/app/go/route";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const OLD_IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6.6 Mobile/15E148 Safari/604.1";
const YANDEX = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 YaBrowser/24.6.0.0 Yowser/2.5 Safari/537.36";
const BAIDU_APP = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 baiduboxapp/13.40.0.10";
const FB_APP = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/470.0.0.0.0;FBBV/1]";
const person = (ua: string) => new Headers({ "user-agent": ua, "accept-language": "en-US,en;q=0.9", "sec-fetch-mode": "navigate" });
const req = (headers: Headers, method = "GET") => ({ method, headers });

test("a person clicking in Chrome, on an iPhone or in an app browser keeps the tag", () => {
  for (const ua of [CHROME, IPHONE, FB_APP, YANDEX, BAIDU_APP]) {
    assert.equal(looksLikeBot(person(ua)), false, ua);
    assert.equal(untagReason(req(person(ua))), null, ua);
  }
  assert.equal(suspectClick(person(CHROME)), false);
});

test("named crawlers, scripts, preview bots and headless browsers go out untagged", () => {
  for (const ua of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/141.0.0.0 Safari/537.36",
    "python-requests/2.32.3",
    "curl/8.7.1",
    "Go-http-client/2.0",
    "axios/1.7.2",
    "node-fetch/1.0",
    "WhatsApp/2.23.20.0",
    "Discordbot/2.0",
    "Slackbot-LinkExpanding 1.0",
    "Twitterbot/1.0",
    "Mozilla/5.0 (compatible; YandexBot/3.0)",
    "Mozilla/5.0 (compatible; Baiduspider/2.0)",
    "Scrapy/2.11.2 (+https://scrapy.org)",
  ]) {
    assert.equal(looksLikeBot(person(ua)), true, ua);
    assert.ok(untagReason(req(person(ua))), ua);
    assert.equal(suspectClick(person(ua)), true, ua);
  }
  assert.equal(untagReason(req(new Headers({ "accept-language": "en", "sec-fetch-mode": "navigate" }))), "no-user-agent");
});

test("owner, 2026-11-30: HEAD and a bot User-Agent go out untagged; a missing Accept-Language never does (the visitor still reaches the shop)", () => {
  assert.equal(untagReason(req(person(CHROME), "HEAD")), "head");
  assert.equal(untagReason(req(new Headers({ "user-agent": CHROME, "sec-fetch-mode": "navigate" }))), null);
  assert.equal(untagReason(req(new Headers({ "user-agent": OLD_IPHONE }))), null);
});

test("a missing Sec-Fetch-*, or a link opened from Discord, an email or a pasted URL, still keeps the tag", () => {
  assert.equal(untagReason(req(new Headers({ "user-agent": OLD_IPHONE, "accept-language": "en-AU" }))), null);
  assert.equal(untagReason(req(new Headers({ "user-agent": CHROME, "accept-language": "en" }))), null);
  for (const site of ["none", "cross-site"]) {
    assert.equal(untagReason(req(new Headers({ "user-agent": CHROME, "accept-language": "en", "sec-fetch-mode": "navigate", "sec-fetch-site": site }))), null, site);
  }
});

test("those requests only stay out of the server-side click log", () => {
  assert.equal(suspectClick(new Headers({ "user-agent": CHROME, "sec-fetch-mode": "navigate" })), true);
  assert.equal(suspectClick(new Headers({ "user-agent": CHROME, "accept-language": "en" })), true);
  const h = (site?: string) => new Headers({ "user-agent": CHROME, "accept-language": "en-US", "sec-fetch-mode": "navigate", ...(site ? { "sec-fetch-site": site } : {}) });
  assert.equal(suspectClick(h("same-origin")), false);
  assert.equal(suspectClick(h("cross-site")), true);
});

test("stripAffiliateParams removes our EPN and Amazon tags and nothing else", () => {
  assert.equal(
    stripAffiliateParams("https://www.ebay.com/itm/123?_skw=x&mkevt=1&mkcid=1&mkrid=711-53200-19255-0&campid=5339155912&toolid=10001&customid=a&hash=item1"),
    "https://www.ebay.com/itm/123?_skw=x&hash=item1",
  );
  assert.equal(stripAffiliateParams("https://www.amazon.com/dp/B0X?tag=riftcompare-20&ascsubtag=a&psc=1"), "https://www.amazon.com/dp/B0X?psc=1");
  assert.equal(stripAffiliateParams("https://www.tcgplayer.com/product/1?x=1"), "https://www.tcgplayer.com/product/1?x=1");
});

const goUrl = (dest: string) => `https://example.test/go?u=${encodeURIComponent(dest)}&s=ebay&m=US&from=card`;
const EBAY = "https://www.ebay.com/itm/123?mkevt=1&mkrid=711-53200-19255-0&campid=1111111111&customid=old";
const human = { "user-agent": CHROME, "accept-language": "en-US", "sec-fetch-mode": "navigate", "sec-fetch-site": "same-origin" };

test("/go: a person is sent on through our campaign, a bot to the plain page, never a 403", async () => {
  const ok = await GET(new Request(goUrl(EBAY), { headers: human }));
  assert.equal(ok.status, 302);
  assert.match(ok.headers.get("location")!, /campid=5339155912/);
  assert.match(ok.headers.get("x-robots-tag")!, /noindex, nofollow/);
  for (const h of [{ ...human, "user-agent": "curl/8.7.1" }, { ...human, "user-agent": "" }, { ...human, "user-agent": "Googlebot/2.1" }]) {
    const r = await GET(new Request(goUrl(EBAY), { headers: h }));
    assert.equal(r.status, 302);
    assert.doesNotMatch(r.headers.get("location")!, /campid|mkevt|customid/);
    assert.match(r.headers.get("x-robots-tag")!, /noindex, nofollow/);
  }
});

test("/go: a bot sent an Impact link to TCGplayer gets the plain TCGplayer page", async () => {
  const impact = "https://partner.tcgplayer.com/c/7385758/1780961/21018?u=" + encodeURIComponent("https://www.tcgplayer.com/product/1?page=1");
  const r = await GET(new Request(goUrl(impact), { headers: { "user-agent": "curl/8.7.1" } }));
  assert.equal(r.headers.get("location"), "https://www.tcgplayer.com/product/1?page=1");
});

test("/go: a HEAD request never reaches a network", async () => {
  const r = await HEAD(new Request(goUrl(EBAY), { method: "HEAD", headers: human }));
  assert.doesNotMatch(r.headers.get("location") ?? "", /campid|mkevt|customid/);
});

test("/go: not an open redirect", async () => {
  const r = await GET(new Request(goUrl("https://evil.example/x"), { headers: human }));
  assert.equal(new URL(r.headers.get("location")!, "https://example.test").pathname, "/");
});
