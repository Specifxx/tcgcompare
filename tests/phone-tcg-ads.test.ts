import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The phone TCGplayer strip (owner, 2026-12-08): under the rails' width, the InlineAds mounts show the rails' sealed tiles.
const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const code = (p: string) => readFileSync(join(ROOT, p), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const tile = (i: number, image: string | null = `https://img/${i}.jpg`) => ({ id: i, slug: `s${i}`, name: `Box ${i}`, image, cents: 1000 * i, currency: "USD", url: `https://www.tcgplayer.com/product/${i}`, ref: 1000 * i });

test("the strip keeps the rails' order (most popular first), photos only, up to eight, and none under two", async () => {
  const { phoneTcgTiles, PHONE_TCG_MAX } = await import("../src/components/PhoneTcgAds");
  const tiles = phoneTcgTiles([tile(1), tile(2, null), ...[3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => tile(i))]);
  assert.equal(tiles.length, PHONE_TCG_MAX);
  assert.deepEqual(tiles.map((t) => t.id), [1, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(phoneTcgTiles([tile(1)]), []);
});

test("it shows only where the rails do not, from the rails' own sealed tiles, TCGplayer only, labelled, sponsored, never floating", async () => {
  const { PHONE_TCG_UNTIL, PHONE_TCG_ON } = await import("../src/components/PhoneTcgAds");
  const { GUTTER_MIN } = await import("../src/components/GutterAds");
  assert.equal(PHONE_TCG_ON, true);
  assert.equal(PHONE_TCG_UNTIL, GUTTER_MIN, "the strip hands over to the rails at exactly their width");
  const s = code("src/components/PhoneTcgAds.tsx");
  assert.match(s, new RegExp(`min-\\[${GUTTER_MIN}px\\]:hidden`));
  assert.match(s, />Ad<\/span>/);
  assert.match(s, /rel="sponsored nofollow noopener"/);
  assert.match(s, /-phone-tcg`/);
  assert.match(s, /height: PHONE_TCG_H/, "height reserved (CLS 0)");
  assert.doesNotMatch(s, /amazon|ebay|\bfixed\b|sticky/i);
  const layout = code("src/app/layout.tsx");
  assert.match(layout, /<PhoneTcgProvider tiles=\{railTiles\.tcgplayer\}>/);
  assert.match(layout, /<GutterAds ads=\{railTiles\}/, "the same list as the rails");
  assert.match(code("src/components/InlineAds.tsx"), /if \(!INLINE_ADS_ON\) return props\.kit \? null : <PhoneTcgAds/);
});
