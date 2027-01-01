import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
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

// 30 Dec 2026 (owner: "Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides").
test("the strip leads the page: under the title below the rails' width, compact, its own placement, height reserved", async () => {
  const { TITLE_ADS_ON, TITLE_ADS_H, titleAdsHide, topPage } = await import("../src/components/TitleAds");
  const { GUTTER_ADS_ON, GUTTER_MIN } = await import("../src/components/GutterAds");
  const { phoneTcgHide } = await import("../src/components/PhoneTcgAds");
  assert.equal(TITLE_ADS_ON, true);
  assert.equal(GUTTER_ADS_ON, false, "no side rails (owner, 2027-01-01: \"if not we can get rid of them\")");
  assert.equal(TITLE_ADS_H, 162);
  assert.equal(titleAdsHide(), GUTTER_ADS_ON ? `min-[${GUTTER_MIN}px]:hidden` : "", "hands over to the rails at exactly their width");
  assert.equal(phoneTcgHide(), titleAdsHide());
  assert.equal(topPage("/"), "home");
  assert.equal(topPage("/card/some-box"), "card");
  const s = code("src/components/TitleAds.tsx");
  assert.match(s, new RegExp(`"min-\\[${GUTTER_MIN}px\\]:hidden"`), "a literal Tailwind can read");
  assert.equal(s.match(/height: TITLE_ADS_H/g)?.length, 2, "the same height before and after it draws (CLS 0)");
  assert.match(s, /-phone-tcg-top`/);
  assert.match(s, />Ad</);
  assert.match(s, /rel="sponsored nofollow noopener"/);
  assert.match(s, /CORE_QUIET/);
  assert.doesNotMatch(s, /amazon|\bfixed\b|sticky/i);
});

test("every list, set, guide and tool page has the strip once, under its title, and no second block below its content", () => {
  const found = readdirSync(join(ROOT, "src/app"), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && code(`src/app/${f}`).includes("<TitleAds"));
  assert.ok(found.length >= 15, `${found.length} pages`);
  for (const f of found) {
    const t = code(`src/app/${f}`);
    assert.equal(t.match(/<TitleAds/g)?.length, 1, f);
    const h1 = t.search(/<h1/);
    assert.ok(h1 === -1 || h1 < t.indexOf("<TitleAds"), `${f}: under the title`);
    assert.doesNotMatch(t, /<InlineAds /, `${f}: one block`);
  }
  for (const f of ["src/app/page.tsx", "src/app/card/[slug]/page.tsx"]) assert.doesNotMatch(code(f), /<TitleAds/, `${f} has its own places`);
  assert.doesNotMatch(code("src/app/layout.tsx"), /PhoneTopAd|<TitleAds/, "never above a title (owner, 2026-12-21)");
});

test("the rails start under a home page's hero and shop ads, and never follow the scroll", () => {
  assert.match(code("src/components/GutterAds.tsx"), /useRailTop\(wide, /);
  assert.match(code("src/lib/use-rail-top.ts"), /\.had-hero, \.had-browse/);
  assert.doesNotMatch(code("src/lib/use-rail-top.ts"), /"scroll"/);
});
