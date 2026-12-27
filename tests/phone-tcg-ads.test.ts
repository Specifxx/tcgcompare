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
  assert.match(s, new RegExp(`GUTTER_ADS_ON \\? "min-\\[${GUTTER_MIN}px\\]:hidden"`));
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

test("phones see the strip at the top, in the first screen, not below the content (owner, 2026-12-10)", async () => {
  const { PHONE_TOP_ON, PHONE_TOP_H, topPage } = await import("../src/components/PhoneTcgAds");
  assert.equal(PHONE_TOP_ON, false, "the top banner ad is gone for good (owner, 2026-12-21)");
  assert.equal(PHONE_TOP_H, 116);
  assert.equal(topPage("/"), "home");
  assert.equal(topPage("/card/some-box"), "card");
  const s = readFileSync(join(process.cwd(), "src/components/PhoneTcgAds.tsx"), "utf8");
  const top = s.slice(s.indexOf("export function PhoneTopAd"));
  assert.match(top, /md:hidden/, "phones only");
  assert.match(top, /height: PHONE_TOP_H/, "height reserved (CLS 0)");
  assert.match(top, /-phone-tcg-top`/);
  assert.match(top, />Ad</);
  assert.doesNotMatch(top, /amazon|ebay|\bfixed\b|sticky/i);
  assert.match(s, /PHONE_TOP_ON && !CORE_QUIET \? "max-md:hidden"/, "the lower strip leaves phones to the top one only while that is on");
  const layout = readFileSync(join(process.cwd(), "src/app/layout.tsx"), "utf8");
  assert.ok(layout.indexOf("<PhoneTopAd") > -1 && layout.indexOf("<PhoneTopAd") < layout.indexOf("{children}<SiteBanner"), "above the page");
});

test("a set's own page leads with that set's products and says so only when three or more are from it (owner, 2026-12-27)", async () => {
  const { aboutTiles, phoneTcgHeadline } = await import("../src/components/PhoneTcgAds");
  const t = (id: number, setId: number) => ({ id, setId, slug: `p${id}`, name: `P${id}`, image: `https://img/${id}.jpg`, cents: 100, currency: "USD", url: `https://www.tcgplayer.com/product/${id}`, ref: null }) as never;
  const about = { id: 7, name: "Set Seven", skip: 3 };
  const out = aboutTiles([t(1, 1), t(3, 7), t(4, 7)], [t(4, 7), t(5, 7), t(6, 7), t(8, 2)], about);
  assert.deepEqual(out.map((x) => x.id), [4, 5, 6, 1], "its own first, no repeat, never the page's own product");
  assert.equal(phoneTcgHeadline(out, about), "Set Seven");
  assert.equal(phoneTcgHeadline(out.slice(1), about), "Popular sealed");
  assert.equal(phoneTcgHeadline(out, null), "Popular sealed");
  assert.deepEqual(aboutTiles([t(1, 1)]).map((x) => x.id), [1]);
});

test("it hides only where another TCGplayer block really shows: with the rails and the top strip off, every width has it (2026-12-27)", async () => {
  const { phoneTcgHide } = await import("../src/components/PhoneTcgAds");
  const { GUTTER_ADS_ON } = await import("../src/components/GutterAds");
  assert.equal(Boolean(GUTTER_ADS_ON), false);
  assert.equal(phoneTcgHide(), "");
});

