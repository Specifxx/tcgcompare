import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AD_CASE_MAX, siteLineup, type AdItem } from "../src/lib/ad-lineup";
import { BIG_TICKET } from "../src/lib/big-ticket";
import { bigCaseItems, casesFirst, ebayButton } from "../src/lib/big-ticket-items";
import { bigTicketCases, homeAds } from "../src/lib/card-ads";
import { products, refCents } from "../src/lib/data";
import { sealedInSet } from "../src/lib/hubs";
import { movingBoards } from "../src/lib/home-moving";

// Owner, 2026-12-31: "we need a big push for big ticket items worth $600+ like cases and try to get the buy_clicks there".
const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("the big ticket cases are cases of US$600 to US$4,000 from several games, each sold today", () => {
  const list = bigTicketCases(8);
  assert.ok(list.length >= 6);
  for (const p of list) assert.ok(refCents(p.id)! >= BIG_TICKET && refCents(p.id)! <= AD_CASE_MAX && /\bcase\b/i.test(p.name), p.name);
  assert.ok(new Set(list.map((p) => p.setId)).size === list.length, "a different set each");
});

test("every US$600+ buy row carries eBay's button, a cheaper one never does", () => {
  for (const i of bigCaseItems(8)) assert.ok(i.ebay?.query && i.best.length, i.name);
  const cheap = products().find((p) => p.kind === "sealed" && (refCents(p.id) ?? 0) > 0 && refCents(p.id)! < 10_000)!;
  assert.equal(ebayButton(cheap), null);
  const row = src("components/SealedQuickBuy.tsx");
  assert.match(row, /p\.ebay && <EbayButton/);
  assert.match(row, /rel="sponsored nofollow noopener"[^>]*aria-label=\{`\$\{name\} on eBay`\}/);
});

test("a set's block opens with its own case and still holds its boxes", () => {
  const [p] = bigTicketCases(1);
  const all = sealedInSet(p.setId);
  const out = casesFirst(all);
  assert.equal(out.length, all.length);
  assert.match(out[0].name, /\bcase\b/i);
  assert.ok(out.slice(0, 6).some((x) => x.sealedType !== "Case") || all.every((x) => x.sealedType === "Case"));
});

test("a US$600+ case leads the ads before a cheaper one, however popular", () => {
  const it = (name: string, set: string, pop: number, cents: number): AdItem => ({ line: "a", set, name, pop, cents });
  const out = siteLineup([it("A Booster Box Case", "1", 99, 27_000), it("B Booster Box Case", "2", 1, 70_000)], (x) => x, ["a"], 2);
  assert.equal(out[0].name, "B Booster Box Case");
  const ads = homeAds();
  assert.ok(ads.tcg.slice(0, 2).every((t) => t.cents >= BIG_TICKET), "both leading home ads are big ticket");
});

test("the home section opens on the cases, with US dollars named abroad", () => {
  const c = { slug: "x", name: "X Case", set: null, image: null, cents: 80_000, currency: "USD", boxes: 12, abroad: true };
  const [b] = movingBoards({ gold: null, savings: [], vs: "market", backs: [], cases: [c, { ...c, boxes: null }, { ...c, abroad: false }] });
  assert.equal(b.id, "cases");
  assert.match(b.rows[0].price, /^US\$800/);
  assert.equal(b.rows[0].badge, "12 boxes");
  assert.equal(b.rows[1].badge, "Sealed case");
  assert.match(b.rows[2].price, /^\$800/);
  assert.match(src("app/page.tsx"), /"booster-box", "case"/);
  assert.match(src("app/sealed/[type]/page.tsx"), /from="big_cases"/);
});
