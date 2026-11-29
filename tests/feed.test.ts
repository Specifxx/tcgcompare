// Google Shopping feeds as a store source (lib/import/feed.ts, 2026-11-29). Offline: fixtures and a fake fetch.
import test from "node:test";
import assert from "node:assert/strict";
import { SITE } from "../src/site.config";
import { feedListing, feedVerdict, parseFeed, parsePrice, runFeeds, type FeedStore } from "../src/lib/import/feed";

const store: FeedStore = { key: "bangerpack", name: "Bangerpack", base: "https://bangerpack.com", market: "EU", feed: "https://cdn.bangerpack.com/shopping-en.xml" };

const item = (o: { title?: string; link?: string; price?: string; sale?: string; avail?: string; cond?: string; type?: string; extra?: string }) => `<item>
  <g:id>1</g:id>
  <title><![CDATA[${o.title ?? "Gundam Card Game Booster Box ST01 &amp; Co"}]]></title>
  <link>${o.link ?? "https://bangerpack.com/products/gundam-booster-box"}</link>
  <g:price>${o.price ?? "89.95 EUR"}</g:price>
  ${o.sale ? `<g:sale_price>${o.sale}</g:sale_price>` : ""}
  <g:availability>${o.avail ?? "in_stock"}</g:availability>
  <g:condition>${o.cond ?? "new"}</g:condition>
  ${o.type ? `<g:product_type>${o.type}</g:product_type>` : ""}${o.extra ?? ""}
</item>`;
const rss = (...items: string[]) => `<?xml version="1.0"?><rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>x</title><link>https://bangerpack.com</link>${items.join("")}</channel></rss>`;

test("parseFeed reads RSS items, CDATA (literal) and entities, the channel is not an item", () => {
  const items = parseFeed(rss(item({})));
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Gundam Card Game Booster Box ST01 &amp; Co");
  assert.equal(items[0].priceText, "89.95 EUR");
  assert.equal(items[0].availability, "in_stock");
});

test("parseFeed reads Atom entries and an effective sale price only inside its window", () => {
  const atom = `<feed xmlns:g="http://base.google.com/ns/1.0"><entry><title>Pokemon Elite Trainer Box</title><link href="https://bangerpack.com/p/1"/><g:price>50.00 EUR</g:price><g:availability>in stock</g:availability></entry></feed>`;
  const a = parseFeed(atom);
  assert.equal(a[0].link, "https://bangerpack.com/p/1");
  assert.equal(a[0].availability, "in_stock");
  const sale = (win: string) => parseFeed(rss(item({ price: "50.00 EUR", sale: "40.00 EUR", extra: `<g:sale_price_effective_date>${win}</g:sale_price_effective_date>` })), Date.parse("2026-11-29T00:00:00Z"))[0].priceText;
  assert.equal(sale("2026-11-27T00:00:00Z/2026-12-01T00:00:00Z"), "40.00 EUR");
  assert.equal(sale("2026-12-05T00:00:00Z/2026-12-09T00:00:00Z"), "50.00 EUR");
});

test("parsePrice: points, decimal commas, thousands, no currency", () => {
  assert.deepEqual(parsePrice("12.99 EUR"), { cents: 1299, currency: "EUR" });
  assert.deepEqual(parsePrice("12,99 EUR"), { cents: 1299, currency: "EUR" });
  assert.deepEqual(parsePrice("1.299,00 EUR"), { cents: 129900, currency: "EUR" });
  assert.deepEqual(parsePrice("1,299.00 EUR"), { cents: 129900, currency: "EUR" });
  assert.equal(parsePrice("12.99"), null);
  assert.equal(parsePrice("0.00 EUR"), null);
});

const get = (i: Parameters<typeof item>[0]) => feedListing(parseFeed(rss(item(i)))[0], store, SITE.lines ?? []);

test("feedListing: a new, in-stock, own-host, EUR listing of one game becomes a crawl listing", () => {
  const r = get({});
  assert.ok("listing" in r);
  if ("listing" in r) {
    assert.deepEqual(r.listing.lines, ["gun"]);
    assert.equal(r.listing.cents, 8995);
    assert.equal(r.listing.inStock, true);
    assert.deepEqual(r.listing.ids, []);
  }
});

test("feedListing refuses: other currency, used, off-host link, http, no game, two games", () => {
  assert.deepEqual(get({ price: "89.95 USD" }), { refuse: "currency" });
  assert.deepEqual(get({ cond: "used" }), { refuse: "condition" });
  assert.deepEqual(get({ link: "https://evil.example/products/x" }), { refuse: "link" });
  assert.deepEqual(get({ link: "http://bangerpack.com/products/x" }), { refuse: "link" });
  assert.deepEqual(get({ title: "Sleeves matte black 100 pack" }), { refuse: "no-game" });
  assert.deepEqual(get({ title: "Gundam and Pokemon Booster Box" }), { refuse: "no-game" });
});

test("feedListing: out of stock is a listing that is not in stock; pre-order is sellable and flagged", () => {
  const out = get({ avail: "out_of_stock" });
  assert.ok("listing" in out && out.listing.inStock === false);
  const pre = get({ avail: "preorder" });
  assert.ok("listing" in pre && pre.listing.inStock && pre.listing.preorder === true);
});

const fakeFetch = (routes: Record<string, { status: number; body: string }>) => {
  const seen: string[] = [];
  const f = (async (url: string) => {
    seen.push(url);
    const r = routes[url] ?? { status: 404, body: "" };
    return new Response(r.body, { status: r.status });
  }) as unknown as typeof fetch;
  return { f, seen };
};
const opts = (f: typeof fetch) => ({ lines: SITE.lines ?? [], fetch: f, sleep: async () => {}, delayMs: 0 });

test("runFeeds: robots.txt first, then one feed request; listings come back as an own store", async () => {
  const { f, seen } = fakeFetch({
    "https://cdn.bangerpack.com/robots.txt": { status: 404, body: "" },
    "https://cdn.bangerpack.com/shopping-en.xml": { status: 200, body: rss(item({}), item({ title: "Sleeves", link: "https://bangerpack.com/p/2" })) },
  });
  const [run] = await runFeeds([store], opts(f));
  assert.equal(run.ok, true);
  assert.equal(run.own, true);
  assert.equal(run.listings.length, 1);
  assert.deepEqual(seen, ["https://cdn.bangerpack.com/robots.txt", "https://cdn.bangerpack.com/shopping-en.xml"]);
});

test("runFeeds: a robots.txt that disallows the feed, a 403 and a wrong-currency feed are not read, never worked around", async () => {
  const dis = fakeFetch({ "https://cdn.bangerpack.com/robots.txt": { status: 200, body: "User-agent: *\nDisallow: /" } });
  assert.equal((await runFeeds([store], opts(dis.f)))[0].ok, false);
  assert.deepEqual(dis.seen, ["https://cdn.bangerpack.com/robots.txt"]);
  const blocked = fakeFetch({ "https://cdn.bangerpack.com/robots.txt": { status: 404, body: "" }, "https://cdn.bangerpack.com/shopping-en.xml": { status: 403, body: "no" } });
  const [b] = await runFeeds([store], opts(blocked.f));
  assert.equal(b.ok, false);
  assert.match(b.reason ?? "", /403/);
  const usd = fakeFetch({ "https://cdn.bangerpack.com/robots.txt": { status: 404, body: "" }, "https://cdn.bangerpack.com/shopping-en.xml": { status: 200, body: rss(item({ price: "9.00 USD" })) } });
  const [u] = await runFeeds([store], opts(usd.f));
  assert.equal(u.ok, false);
  assert.match(u.reason ?? "", /currency/);
});

test("feedVerdict: not read yet is amber, all stale red, some stale amber", () => {
  const now = Date.parse("2026-11-30T00:00:00Z");
  const ident = "bangerpack.com|EU";
  assert.equal(feedVerdict({}, [store], now).status, "warn");
  assert.equal(feedVerdict({ [ident]: "2026-11-29T12:00:00Z" }, [store], now).status, "ok");
  assert.equal(feedVerdict({ [ident]: "2026-11-20T12:00:00Z" }, [store], now).status, "fail");
  const two = [store, { ...store, key: "b", base: "https://b.example" }];
  assert.equal(feedVerdict({ [ident]: "2026-11-29T12:00:00Z" }, two, now).status, "warn");
});

test("a nested shipping price is never the item's price; CDATA stays literal", () => {
  const ship = `<g:shipping><g:country>DE</g:country><g:price>4.95 EUR</g:price></g:shipping>`;
  const xml = rss(`<item><title><![CDATA[Gundam Booster Box &amp;amp; more]]></title><link>https://bangerpack.com/p/1</link>${ship}<g:price>89.95 EUR</g:price><g:availability>in_stock</g:availability></item>`);
  const [it] = parseFeed(xml);
  assert.equal(it.priceText, "89.95 EUR");
  assert.equal(it.title, "Gundam Booster Box &amp;amp; more");
});

test("runFeeds: a feed that yields nothing usable (wrong base, mixed currency) is not 'read'", async () => {
  const robots = { status: 404, body: "" };
  const off = fakeFetch({ "https://cdn.bangerpack.com/robots.txt": robots, "https://cdn.bangerpack.com/shopping-en.xml": { status: 200, body: rss(item({ link: "https://other.example/p" }), item({ link: "https://other.example/q" })) } });
  const [a] = await runFeeds([store], opts(off.f));
  assert.equal(a.ok, false);
  assert.match(a.reason ?? "", /no usable listings/);
  const mixed = fakeFetch({ "https://cdn.bangerpack.com/robots.txt": robots, "https://cdn.bangerpack.com/shopping-en.xml": { status: 200, body: rss(item({ price: "9.00 USD" }), item({ price: "9.00 USD", link: "https://bangerpack.com/p/2" }), item({ link: "https://bangerpack.com/p/3" })) } });
  const [b] = await runFeeds([store], opts(mixed.f));
  assert.equal(b.ok, false);
  assert.match(b.reason ?? "", /currency/);
});

test("runFeeds: variants on one page stay apart when their titles differ", async () => {
  const f = fakeFetch({ "https://cdn.bangerpack.com/robots.txt": { status: 404, body: "" }, "https://cdn.bangerpack.com/shopping-en.xml": { status: 200, body: rss(item({ title: "Gundam Booster Box", price: "90.00 EUR" }), item({ title: "Gundam Booster Pack", price: "4.00 EUR" })) } });
  const [r] = await runFeeds([store], opts(f.f));
  assert.equal(r.listings.length, 2);
});
