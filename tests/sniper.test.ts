import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  dropEvents,
  dropId,
  dropMessage,
  EXTENSION_PROMO_UNTIL,
  extensionPromo,
  MAX_POSTS,
  MIN_HOURS_BETWEEN_DROPS,
  lastPostAt,
  mayPostNow,
  eligible,
  embedFor,
  preorderEvents,
  isNew,
  emptySniperState,
  judgeLive,
  productPath,
  rankEvents,
  spreadGames,
  MAX_PER_GAME,
  recordPosted,
  restockEvents,
  telegramText,
  type SniperProduct,
  type SniperStore,
  type Tuple,
} from "@/lib/sniper";

const fx = { USD: 1, AUD: 1.5, CAD: 1.4, EUR: 0.9, GBP: 0.75, SGD: 1.3 };
const box: SniperProduct = { id: 1, slug: "some-booster-box", name: "Some Booster Box", sealedType: "Booster Box", image: null, line: "pkm", marketCents: 10000 };
const pack: SniperProduct = { ...box, id: 2, slug: "pack", sealedType: "Booster Pack" };
const ygo: SniperProduct = { ...box, id: 3, slug: "pkj-box", line: "pkj" };
const products = new Map([box, pack, ygo].map((p) => [p.id, p]));
const us: SniperStore = { key: "shopus", name: "Shop US", base: "https://shop-us.example", market: "US" };
const au: SniperStore = { key: "shopau", name: "Shop AU", base: "https://shop-au.example", market: "AU" };
const stores = new Map([us, au].map((s) => [s.key, s]));
const at = "2026-11-19T09:47:00.000Z";
const NOW = Date.parse(at);

test("only the covered games' headline sealed products with a real market price are eligible", () => {
  assert.equal(eligible(box), true);
  assert.equal(eligible(pack), false, "loose packs are noise");
  assert.equal(eligible(ygo), false, "Pokémon Japan is priced in yen");
  for (const line of ["mtg", "op", "rb", "lor", "ygo", "gun", "ua", "fw", "dg", "swu", "fab", "cp"]) assert.equal(eligible({ ...box, line }), true, line);
  assert.equal(eligible({ ...box, marketCents: 1000 }), false, "under US$25");
  assert.equal(eligible({ ...box, marketCents: null }), false);
});

test("a restock is this run's event, inside the price band, with its variant ref", () => {
  const ev = restockEvents({
    events: [
      { p: 1, s: "shopus", c: 9900, r: "box", t: at },
      { p: 1, s: "shopus", c: 11000, r: "box-dear", t: at }, // 10% over market: a listing, not a find (2026-12-08)
      { p: 1, s: "shopau", c: 30000, r: "box", t: at }, // A$300 = US$200, twice market: a wrong match or a scalper
      { p: 1, s: "shopus", c: 9000, r: "box", t: "2026-11-18T21:37:00.000Z" }, // an older run
      { p: 2, s: "shopus", c: 500, r: "pack", t: at },
    ],
    at,
    products,
    stores,
    fx,
    offers: () => [["shopus", 9900, 1, "box?variant=7"]] as Tuple[],
  });
  assert.equal(ev.length, 1);
  assert.equal(ev[0].ref, "box?variant=7");
  assert.equal(ev[0].store.key, "shopus");
});

test("a drop is the market's cheapest in-stock store price falling 10%+, never a pre-order, never far under market", () => {
  const prev = { "1": { o: [["shopus", 10000, 1, "a?variant=1"], ["tcgplayer", 9000, 1, "https://tcgplayer"]] as Tuple[] } };
  const cur = (cents: number, flags = 1) => ({ "1": { o: [["shopus", cents, flags, "a?variant=1"], ["tcgplayer", 8000, 1, "https://tcgplayer"]] as Tuple[] } });
  assert.equal(dropEvents({ prev, cur: cur(8500), products, stores, fx }).length, 1);
  assert.equal(dropEvents({ prev, cur: cur(8500), products, stores, fx })[0].kind, "drop");
  assert.equal(dropEvents({ prev, cur: cur(9500), products, stores, fx }).length, 0, "5% is not a drop");
  assert.equal(dropEvents({ prev, cur: cur(4000), products, stores, fx }).length, 0, "40% of market is not a deal, it is a wrong price");
  assert.equal(dropEvents({ prev, cur: cur(8500, 3), products, stores, fx }).length, 0, "a pre-order");
  assert.equal(dropEvents({ prev: undefined, cur: cur(8500), products, stores, fx }).length, 0);
});

test("dedupe: a store's restock once per cooldown; a drop again only a further 5% lower or after its cooldown", () => {
  const [r] = restockEvents({ events: [{ p: 1, s: "shopus", c: 9900, r: "box", t: at }], at, products, stores, fx, offers: () => [] });
  const s1 = recordPosted(emptySniperState(), [r], NOW);
  assert.equal(rankEvents([r], s1, NOW + 86_400_000).length, 0);
  assert.equal(rankEvents([r], s1, NOW + 4 * 86_400_000).length, 1);
  const d = { kind: "drop" as const, product: box, store: us, cents: 9000, ref: "a", was: 10000, pct: 10 };
  const s2 = recordPosted(emptySniperState(), [d], NOW);
  assert.equal(rankEvents([d], s2, NOW + 86_400_000).length, 0);
  assert.equal(rankEvents([{ ...d, cents: 8500 }], s2, NOW + 86_400_000).length, 1);
});

test("one post per product a run, restocks before drops", () => {
  const r = { kind: "restock" as const, product: box, store: au, cents: 15000, ref: "a" };
  const d = { kind: "drop" as const, product: box, store: us, cents: 9000, ref: "a", was: 10000, pct: 10 };
  const ranked = rankEvents([d, r], emptySniperState(), NOW);
  assert.deepEqual(ranked.map((e) => e.kind), ["restock"]);
});

test("the live check: available, the same variant, no dearer than ours", () => {
  const js = { variants: [{ id: 7, available: true, price: 10999 }, { id: 8, available: false, price: 9000 }] };
  assert.deepEqual(judgeLive(js, "7", 11000), { ok: true, cents: 10999 });
  assert.equal(judgeLive(js, "8", 9000).ok, false, "sold out now");
  assert.equal(judgeLive(js, "9", 9000).ok, false, "variant gone");
  assert.equal(judgeLive(js, "7", 9000).ok, false, "dearer now");
  assert.deepEqual(judgeLive(js, null, 11000), { ok: true, cents: 10999 }, "no variant: the cheapest available one");
  assert.equal(judgeLive(null, "7", 11000).ok, false, "no answer, no post");
  assert.equal(judgeLive({ variants: [] }, null, 11000).ok, false);
});

test("product paths: a handle or a URL on the store's own host only", () => {
  assert.deepEqual(productPath("box-1?variant=7", "https://shop-us.example"), { handle: "box-1", variant: "7" });
  assert.deepEqual(productPath("https://www.shop-us.example/products/box-1", "https://shop-us.example"), { handle: "box-1", variant: null });
  assert.equal(productPath("https://elsewhere.example/products/box-1", "https://shop-us.example"), null);
  assert.equal(productPath("https://shop-us.example/MTG-Box/WOCD6426-BOX", "https://shop-us.example"), null);
});

test("the post: the live price in the store's own currency, a live 'checked' timestamp, a tagged link to our page", () => {
  const r = { kind: "restock" as const, product: box, store: au, cents: 15000, ref: "a" };
  const em = embedFor(r, 14999, NOW, "https://tcgprices.app");
  assert.match(em.description, /A\$149\.99/);
  assert.match(em.description, new RegExp(`<t:${NOW / 1000}:R>`));
  assert.equal(em.url, "https://tcgprices.app/card/some-booster-box?utm_source=discord&utm_medium=social&utm_campaign=price-gap", "price-gap through the TCGplayer sale");
  assert.match(embedFor(r, 14999, Date.UTC(2026, 11, 2), "https://tcgprices.app").url, /utm_campaign=sealed-sniper$/);
  // owner, 2026-12-01: the post now links a tagged eBay search (dropLinks, below); never an eBay price
  assert.doesNotMatch(em.description, /\[eBay\][^\n]*?[$£€]\s?\d|eBay price/i, "no eBay price");
});

test("the script checks the store before every post and never calls eBay", () => {
  const src = fs.readFileSync("scripts/sniper.ts", "utf8");
  assert.match(src, /judgeLive\(/);
  assert.match(src, /StoreSession/);
  assert.doesNotMatch(src, /ebay/i);
  const wf = fs.readFileSync(".github/workflows/refresh-prices.yml", "utf8");
  assert.match(wf, /scripts\/sniper\.ts/);
  assert.ok(wf.indexOf("scripts/sniper.ts") < wf.indexOf("Commit data"), "runs before the data commit, so HEAD is the previous prices");
});

test("one run is one drop: one message with every post, each link tagged with the drop", () => {
  const r = { kind: "restock" as const, product: box, store: au, cents: 15000, ref: "a" };
  const drop = dropId(Date.UTC(2026, 10, 20, 21, 37));
  assert.equal(drop, "sniper-2026112021");
  const em = embedFor(r, 14999, NOW, "https://tcgprices.app", drop);
  assert.match(em.url, /&utm_content=sniper-2026112021$/);
  const m = dropMessage([em, em]);
  assert.equal(m.embeds.length, 2);
  assert.match(m.content, /2 finds/);
  assert.doesNotMatch(m.content, /deal/i, "a restock is a find, not a deal");
  assert.ok(MAX_POSTS <= 5, "five a drop: quality over quantity (owner, 2026-12-08)");
  assert.deepEqual(m.allowed_mentions, { parse: [] });
  assert.ok(MAX_POSTS <= 10, "Discord takes at most 10 embeds in one message");
  const src = fs.readFileSync("scripts/sniper.ts", "utf8");
  assert.equal((src.match(/await post\(/g) ?? []).length, 1, "the script posts once a run");
});

test("Telegram gets the same drop as one plain message: no Discord markup, links tagged telegram, under 4,096 characters", () => {
  const r = { kind: "restock" as const, product: box, store: au, cents: 15000, ref: "a" };
  const em = embedFor(r, 14999, NOW, "https://tcgprices.app", "sniper-2026112021");
  const t = telegramText([em, em]);
  assert.match(t, /^Sealed Sniper: 2 finds/);
  assert.doesNotMatch(t, /\*\*|<t:|\]\(/);
  assert.match(t, /at 09:47 UTC/);
  assert.match(t, /utm_source=telegram&.*utm_content=sniper-2026112021/);
  assert.doesNotMatch(t, /utm_source=discord/);
  assert.ok(telegramText(Array.from({ length: 10 }, () => ({ ...em, description: em.description + "x".repeat(900) }))).length <= 4096);
  const src = fs.readFileSync("scripts/sniper.ts", "utf8");
  assert.equal((src.match(/await postTelegram\(/g) ?? []).length, 1, "one Telegram message a run");
  const wf = fs.readFileSync(".github/workflows/refresh-prices.yml", "utf8");
  assert.match(wf, /TELEGRAM_BOT_TOKEN: \$\{\{ secrets\.TELEGRAM_BOT_TOKEN \}\}/);
});

test("the Chrome extension line rode every drop until 8 Dec, tagged per channel, then disappears by itself", () => {
  const r = { kind: "restock" as const, product: box, store: au, cents: 15000, ref: "a" };
  const em = embedFor(r, 14999, NOW, "https://tcgprices.app", "sniper-2026112221");
  const during = Date.UTC(2026, 10, 23, 9, 47);
  assert.match(dropMessage([em], during).content, /Chrome extension.*<https:\/\/chromewebstore\.google\.com\/\S+utm_source=discord\S+>/s);
  assert.match(telegramText([em], during), /Chrome extension.*utm_source=telegram&utm_medium=social&utm_campaign=extension/s);
  assert.doesNotMatch(telegramText([em], during), /utm_source=discord/);
  assert.equal(extensionPromo("discord", EXTENSION_PROMO_UNTIL), null);
  assert.doesNotMatch(dropMessage([em], EXTENSION_PROMO_UNTIL).content, /Chrome/);
  assert.doesNotMatch(telegramText([em], EXTENSION_PROMO_UNTIL), /Chrome/);
  assert.ok(EXTENSION_PROMO_UNTIL <= Date.UTC(2026, 11, 8, 0, 0), "ended 8 Dec: no ad line on the drops");
});

test("a first pre-order in a market is posted once, before restocks, and only where that market was read before", () => {
  const ca: SniperStore = { key: "shopca", name: "Shop CA", base: "https://shop-ca.example", market: "CA" };
  const st = new Map([us, au, ca].map((x) => [x.key, x]));
  const other: Tuple = ["shopca", 20000, 1, "other-box"]; // CA was read: another product listed there
  const prev = { "2": { o: [other] }, "1": { o: [["shopus", 9000, 1, "box"] as Tuple] } };
  const cur = { "1": { o: [["shopus", 9000, 1, "box"] as Tuple, ["shopca", 13999, 2, "box-pre?variant=7"] as Tuple] } };
  const ev = preorderEvents({ prev, cur, products, stores: st, fx });
  assert.equal(ev.length, 1);
  assert.equal(ev[0].kind, "preorder");
  assert.equal(ev[0].store.market, "CA");
  assert.equal(preorderEvents({ prev: { "1": prev["1"] }, cur, products, stores: st, fx }).length, 0, "CA not read before: not first");
  assert.equal(preorderEvents({ prev: { ...prev, "1": { o: [...prev["1"].o, ["shopca", 15000, 0, "box"] as Tuple] } }, cur, products, stores: st, fx }).length, 0, "a CA store listed it before, even sold out");
  assert.equal(preorderEvents({ prev, cur: { "1": { o: [["shopca", 13999, 1, "box"] as Tuple] } }, products, stores: st, fx }).length, 0, "in stock is a restock, not a pre-order");
  const em = embedFor(ev[0], 13999, NOW, "https://tcgprices.app");
  assert.match(em.title, /^🇨🇦 First pre-order: Some Booster Box/);
  assert.match(em.description, /first Canadian store we track to take pre-orders/);
  assert.match(em.description, /Open for pre-order at the store/);
  const restock = { kind: "restock" as const, product: pack, store: au, cents: 15000, ref: "a" };
  assert.equal(rankEvents([restock, ev[0]], emptySniperState(), NOW)[0].kind, "preorder");
  const posted = recordPosted(emptySniperState(), ev, NOW);
  assert.equal(isNew(ev[0], posted, NOW + 40 * 86400e3), false, "news once");
});

test("one game takes at most MAX_PER_GAME of a run's lead slots while other games have news", () => {
  const ev = (id: number, line: string) => ({ kind: "drop", product: { ...box, id, line }, store: us, cents: 9000, prevCents: 10000, pct: 10, ref: "a" }) as unknown as Parameters<typeof spreadGames>[0][number];
  const ranked = [1, 2, 3, 4, 5].map((i) => ev(i, "pkm")).concat([ev(6, "mtg"), ev(7, "ygo")]);
  const out = spreadGames(ranked).map((e) => e.product.id);
  assert.deepEqual(out.slice(0, MAX_PER_GAME + 2), [1, 2, 3, 6, 7]);
  assert.deepEqual(out.slice(-2), [4, 5], "the rest still follow, so a quiet day fills its slots");
});

test("a Riftbound deal names RiftCompare and links it (campaign brand); other games don't", () => {
  const rb = { kind: "restock" as const, product: { ...box, line: "rb" }, store: au, cents: 15000, ref: "a" };
  const em = embedFor(rb, 14999, NOW, "https://tcgprices.app", "sniper-2026112021");
  assert.match(em.description, /on \[RiftCompare\]\(https:\/\/riftcompare\.com\/legacy-preorders\?utm_source=discord&utm_medium=social&utm_campaign=brand&utm_content=sniper-2026112021\)/);
  assert.match(telegramText([em]), /RiftCompare: https:\/\/riftcompare\.com\/legacy-preorders\?utm_source=telegram&/);
  const later = embedFor(rb, 14999, Date.UTC(2026, 11, 14, 1), "https://tcgprices.app");
  assert.match(later.description, /riftcompare\.com\/sealed\?/);
  const other = embedFor({ ...rb, product: { ...box, line: "pkm" } }, 14999, NOW, "https://tcgprices.app");
  assert.doesNotMatch(other.description, /riftcompare/i);
});

test("through the TCGplayer sale a drop leads with one real price gap, every link tagged price-gap, then the plain feed returns", async () => {
  const { priceGap, biggestGap, gapLine, PRICE_GAP_UNTIL, GAP_MIN_STORES } = await import("@/lib/sniper");
  const us2: SniperStore = { key: "us2", name: "Shop US 2", base: "https://us2.example", market: "US" };
  const us3: SniperStore = { key: "us3", name: "Shop US 3", base: "https://us3.example", market: "US" };
  const all = new Map([us, au, us2, us3].map((s) => [s.key, s]));
  const r = { kind: "restock" as const, product: box, store: us, cents: 11000, ref: "a" };
  const tuples: Tuple[] = [["us2", 13900, 1, "x"], ["us3", 12500, 1, "y"], ["shopau", 99900, 1, "z"], ["us3", 20000, 2, "pre"], ["ebay", 30000, 1, "e"]];
  const g = priceGap(r, 10999, tuples, all, fx)!;
  assert.deepEqual([g.low, g.high, g.stores, g.market], [10999, 13900, 3, "US"], "same market, in stock, real stores only; the low is the checked price");
  assert.ok(GAP_MIN_STORES >= 3);
  assert.equal(priceGap(r, 10999, tuples.slice(0, 1), all, fx), null, "two stores is not a spread");
  assert.equal(priceGap(r, 13000, tuples, all, fx), null, "another store is cheaper than the post: no headline");
  assert.equal(priceGap(r, 13000, [["us2", 13900, 1, "x"], ["us3", 14000, 1, "y"]], all, fx), null, "too small a gap");
  assert.equal(priceGap({ ...r, kind: "preorder" }, 10999, tuples, all, fx), null);
  assert.equal(biggestGap([null, g, { ...g, usd: 1 }]), g);
  const during = Date.UTC(2026, 10, 28, 9, 47);
  const line = gapLine(g, "https://tcgprices.app", "sniper-2026112809", during);
  assert.match(line, /Some Booster Box\*\* ranges \*\*\$109\.99 to \$139\.00\*\* across 3 US stores today/);
  assert.match(line, /<https:\/\/tcgprices\.app\/card\/some-booster-box\?utm_source=discord&utm_medium=social&utm_campaign=price-gap&utm_content=sniper-2026112809>/);
  assert.doesNotMatch(line, /Shop US 2|Shop US 3/, "the dear store is never named");
  const em = embedFor(r, 10999, during, "https://tcgprices.app", "sniper-2026112809");
  assert.match(em.url, /utm_campaign=price-gap/);
  assert.ok(dropMessage([em], during, line).content.startsWith("💸"), "the hook leads the post");
  const t = telegramText([em], during, line);
  assert.match(t, /^💸 Some Booster Box ranges \$109\.99 to \$139\.00 .*utm_source=telegram&utm_medium=social&utm_campaign=price-gap/);
  assert.doesNotMatch(t, /\*\*|<https/);
  assert.match(embedFor(r, 10999, PRICE_GAP_UNTIL, "https://tcgprices.app").url, /utm_campaign=sealed-sniper/, "after the sale the plain feed returns");
  assert.ok(PRICE_GAP_UNTIL <= Date.UTC(2026, 11, 1, 4, 0));
});

// Affiliate links in the drop (owner, 2026-12-01): a tagged eBay search and TCGplayer's page, labelled, no eBay price.
test("each drop post links eBay and TCGplayer through the affiliate tags, labelled", async () => {
  const { dropLinks } = await import("@/lib/sniper");
  const p: SniperProduct = { ...box, id: 42, tcgUrl: "https://www.tcgplayer.com/product/42/pokemon-some-booster-box" };
  const r = { kind: "restock" as const, product: p, store: { key: "s", name: "Shop", base: "https://shop.example", market: "US" as const }, cents: 14999, ref: "h" };
  const l = dropLinks(r);
  assert.match(l.ebay!, /^https:\/\/www\.ebay\.com\/sch\/i\.html\?_nkw=pokemon\+Some\+Booster\+Box|_nkw=pokemon%20Some%20Booster%20Box/);
  assert.match(l.ebay!, /campid=5339155912/);
  assert.match(l.ebay!, /customid=tcgprices-discord-us-restock-42/);
  assert.match(l.tcgplayer!, /^https:\/\/partner\.tcgplayer\.com\/c\/.*subId1=tcgprices-discord-us-restock-42.*u=https%3A%2F%2Fwww\.tcgplayer\.com%2Fproduct%2F42/);
  const em = embedFor(r, 14999, NOW, "https://tcgprices.app");
  assert.match(em.description, /\[eBay\]\(https:\/\/www\.ebay\.com/);
  assert.match(em.description, /affiliate links/);
  assert.doesNotMatch(em.description, /eBay[^\n]*\$\d/, "no eBay price");
  // the EU and Singapore have no eBay site in the rotation: TCGplayer only
  assert.equal(dropLinks({ ...r, store: { ...r.store, market: "EU" } }).ebay, null);
  // no TCGplayer page known: no TCGplayer link, and no label when neither link is there
  const bare = embedFor({ ...r, product: { ...box }, store: { ...r.store, market: "SG" } }, 14999, NOW, "https://tcgprices.app");
  assert.doesNotMatch(bare.description, /affiliate/);
  const tg = telegramText([em], NOW);
  assert.match(tg, /eBay: https:\/\/www\.ebay\.com/);
  assert.match(tg, /\(eBay and TCGplayer are affiliate links\)/);
  assert.doesNotMatch(tg, /\*\(/);
});

test("one drop a day: a run posts only when the last post is 20 hours old (owner, 2027-01-02)", () => {
  const now = Date.parse("2027-01-02T12:00:00Z");
  const st = (iso: string) => ({ v: 1 as const, posted: { a: { at: iso, cents: 1 }, b: { at: "2026-12-30T00:00:00Z", cents: 1 } } });
  assert.equal(mayPostNow(emptySniperState(), now), true, "never posted");
  assert.equal(mayPostNow(st("2027-01-02T03:00:00Z"), now), false, "9 hours ago");
  assert.equal(mayPostNow(st("2027-01-01T15:00:00Z"), now), true, "21 hours ago");
  assert.equal(lastPostAt(st("2027-01-01T15:00:00Z")), Date.parse("2027-01-01T15:00:00Z"));
  assert.ok(MIN_HOURS_BETWEEN_DROPS >= 12, "at most two drops a day, ever");
  const src = fs.readFileSync("scripts/sniper.ts", "utf8");
  assert.match(src, /mayPostNow\(state, Date\.now\(\)\)/, "the script asks the gate before it checks any store");
});
