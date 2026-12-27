// Singles in Google (free SEO audit, 2026-12-14): a card page is indexable only when released AND in stock at a store today, no
// card is in a sitemap, and a set page is indexable only while it holds such a card. Pages stay live (noindex, follow), never 404.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { GOOGLE_CORE_ONLY } from "@/lib/google-core";

// Since 2026-12-27 Google is shown no single at all (lib/google-core.ts); the rules below are what comes back when that switch goes off.
const OPEN = !GOOGLE_CORE_ONLY;
const TO_ALL = GOOGLE_CORE_ONLY ? "not-google" : "everyone";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "singles-gate-"));
process.env.SINGLES_DATA_DIR = dir;
const put = (rel: string, v: unknown) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), JSON.stringify(v));
};
const card = (s: string, ix: 0 | 1, cents = 500) => ({ id: 1, s, n: s, no: "1", r: null, p: { Normal: cents }, ix, since: "2026-12-01" });
put("cards/pokemon/sets/stocked.json", { slug: "stocked", cards: [card("a", 1), card("b", 1), card("c", 0), card("d", 1, 50)] });
put("cards/pokemon/sets/bare.json", { slug: "bare", cards: [card("e", 1)] });
put("offers/pokemon/stocked.json", { a: [["shop", "Normal", 450, 1, "/p/a", "2026-12-14"]], b: [["shop", "Normal", 450, 0, "/p/b", "2026-12-14"]], c: [["shop", "Normal", 450, 1, "/p/c", "2026-12-14"]], d: [["shop", "Normal", 40, 1, "/p/d", "2026-12-14"]] });

const set = (slug: string, indexed: number) => ({ slug, name: slug, abbr: null, groupId: 1, released: null, cards: 4, indexed });

test("a card asks to be indexed only when released and in stock at a store", async () => {
  const { singleInGoogle } = await import("@/lib/singles/store");
  const row = (s: string, ix: 0 | 1, cents = 500) => card(s, ix, cents) as never;
  assert.equal(singleInGoogle("pokemon", "stocked", row("a", 1)), OPEN);
  assert.equal(singleInGoogle("pokemon", "stocked", row("b", 1)), false, "sold out");
  assert.equal(singleInGoogle("pokemon", "stocked", row("c", 0)), false, "not released");
  assert.equal(singleInGoogle("pokemon", "stocked", row("d", 1, 50)), false, "under US$1");
  assert.equal(singleInGoogle("pokemon", "bare", row("e", 1)), false, "no store row");
});

test("a set page asks to be indexed only while it holds a released, stocked card", async () => {
  const { setInGoogle } = await import("@/lib/singles/store");
  assert.equal(setInGoogle("pokemon", set("stocked", 3)), OPEN);
  assert.equal(setInGoogle("pokemon", set("bare", 1)), false);
  assert.equal(setInGoogle("pokemon", set("stocked", 0)), false);
});

test("the stock gate is Google's: every other engine may list a released card and its set (2026-12-22)", async () => {
  const { singleListing, setListing } = await import("@/lib/singles/store");
  const row = (s: string, ix: 0 | 1, cents = 500) => card(s, ix, cents) as never;
  const pokemon = { slug: "pokemon" };
  assert.equal(singleListing(pokemon, "stocked", row("a", 1)), TO_ALL);
  assert.equal(singleListing(pokemon, "stocked", row("b", 1)), "not-google", "sold out");
  assert.equal(singleListing(pokemon, "bare", row("e", 1)), "not-google", "no store row");
  assert.equal(singleListing(pokemon, "stocked", row("c", 0)), "nobody", "not released");
  assert.equal(singleListing(pokemon, "stocked", row("d", 1, 50)), "nobody", "under US$1");
  assert.equal(setListing(pokemon, set("stocked", 3), true), TO_ALL);
  assert.equal(setListing(pokemon, set("bare", 1), true), "not-google");
  assert.equal(setListing(pokemon, set("bare", 1), false), "nobody", "page 2 and on");
  assert.equal(setListing(pokemon, set("stocked", 0), true), "nobody", "no released card");
  // A game a sister site serves stays out of every engine until the owner says otherwise (games.ts).
  const magic = { slug: "magic", index: false };
  assert.equal(singleListing(magic, "stocked", row("a", 1)), "nobody");
  assert.equal(setListing(magic, set("stocked", 3), true), "nobody");
});

test("no single card is in a sitemap", async () => {
  const { cardFiles, cardEntries, indexFiles, setEntries } = await import("@/lib/singles/zone/sitemap");
  const { SINGLES_CARDS_IN_SITEMAP } = await import("@/lib/singles/cards");
  assert.equal(SINGLES_CARDS_IN_SITEMAP, false);
  assert.equal(cardFiles(60_000), 0);
  assert.deepEqual(indexFiles([{ slug: "pokemon", indexed: 6000 }]), ["pages", "pokemon-sets"]);
  assert.deepEqual(cardEntries("pokemon", [set("stocked", 3)], () => [card("a", 1) as never], 1), []);
  assert.deepEqual(setEntries("pokemon", [set("stocked", 3), set("bare", 1)], undefined, (s) => s.slug === "stocked").map((e) => e.path), ["/pokemon/stocked"]);
});

test("old card sitemap files answer an empty list, never a 404", () => {
  const src = fs.readFileSync("src/app/singles/sitemaps/[file]/route.ts", "utf8");
  assert.match(src, /=== 0 && n >= 1\) return xml\(\[\]\)/);
});
