// AI assistants and the buy link (lib/ai-reader.ts, src/app/go/route.ts; owner, 2026-12-22): a reader that names itself lands on our
// product page, a person and a browser an assistant drives for a person go to the shop through our link, every other bot goes on untagged.
import { test } from "node:test";
import assert from "node:assert/strict";
import { GET, HEAD } from "../src/app/go/route";
import { isAiAgent, isAiReader } from "../src/lib/ai-reader";
import { looksLikeBot } from "../src/lib/bot-click";
import { products } from "../src/lib/data";

const READERS = [
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.4; +https://openai.com/gptbot)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +claude-searchbot@anthropic.com)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-User/1.0; +https://docs.mistral.ai/robots)",
  "DuckAssistBot/1.2; (+http://duckduckgo.com/duckassistbot.html)",
  "meta-externalfetcher/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
  "Mozilla/5.0 (compatible; ExaSearchBot/1.0; +https://exa.ai)",
];
const PEOPLE = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 ChatGPT/1.2026.300",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Claude/1.2",
];
const AGENT = "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko; compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent) Chrome/141.0.0.0 Mobile Safari/537.36";
const ua = (v: string) => new Headers({ "user-agent": v });

const EBAY = "https://www.ebay.com/itm/123";
const product = products()[0];
const link = (p: string) => `https://example.test/go?u=${encodeURIComponent(EBAY)}&s=ebay&m=US&from=card${p}`;

test("assistants' readers are known by their own name; no person's browser is", () => {
  for (const r of READERS) assert.equal(isAiReader(ua(r)), true, r);
  for (const p of [...PEOPLE, AGENT]) assert.equal(isAiReader(ua(p)), false, p);
  assert.equal(isAiReader(new Headers()), false);
  assert.equal(isAiAgent(ua(AGENT)), true);
  assert.equal(looksLikeBot(ua(AGENT)), false, "a browser driven for a person is that person");
  for (const x of [...PEOPLE, ...READERS]) assert.equal(isAiAgent(ua(x)), false, x);
});

test("a reader that opens a buy link lands on our product page, uncached and noindex", async () => {
  for (const r of READERS) {
    const res = await GET(new Request(link(`&p=${product.id}`), { headers: ua(r) }));
    assert.equal(res.status, 302);
    assert.equal(res.headers.get("location"), `https://example.test/card/${product.slug}`, r);
    assert.match(res.headers.get("cache-control")!, /no-store/);
    assert.match(res.headers.get("x-robots-tag")!, /noindex/);
  }
  const head = await HEAD(new Request(link(`&p=${product.id}`), { method: "HEAD", headers: ua(READERS[0]) }));
  assert.equal(head.headers.get("location"), `https://example.test/card/${product.slug}`);
});

test("a buy link that names no product, or one we no longer list, sends a reader to the home page", async () => {
  for (const p of ["", "&p=999999999"]) {
    const res = await GET(new Request(link(p), { headers: ua(READERS[0]) }));
    assert.equal(res.headers.get("location"), "https://example.test/", p);
  }
});

test("a person, and a browser an assistant drives for a person, go to the shop through our campaign; another bot goes on untagged", async () => {
  for (const p of [...PEOPLE, AGENT]) {
    const res = await GET(new Request(link(`&p=${product.id}`), { headers: ua(p) }));
    const to = new URL(res.headers.get("location")!);
    assert.equal(to.hostname, "www.ebay.com", p);
    assert.equal(to.searchParams.get("campid"), "5339155912", p);
  }
  const bot = await GET(new Request(link(`&p=${product.id}`), { headers: ua("Mozilla/5.0 (compatible; AhrefsBot/7.0)") }));
  assert.equal(bot.headers.get("location"), EBAY);
});
