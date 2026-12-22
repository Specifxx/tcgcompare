import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { posts } from "../src/lib/posts";
import { BLOG_PHOTOS, blogOgPhoto, blogPhotoUrls } from "../src/content/blog/photos";

test("blog thumbnails: every photo entry is a real post with one to three TCGplayer product photos", () => {
  const slugs = new Set(posts().map((p) => p.slug));
  for (const [slug, ids] of Object.entries(BLOG_PHOTOS)) {
    assert.ok(slugs.has(slug), `${slug} is a post`);
    assert.ok(ids.length >= 1 && ids.length <= 3, slug);
    assert.equal(new Set(ids).size, ids.length, `${slug}: no repeated photo`);
  }
  for (const u of Object.keys(BLOG_PHOTOS).flatMap(blogPhotoUrls)) assert.match(u, /^https:\/\/tcgplayer-cdn\.tcgplayer\.com\/product\/\d+_in_1000x1000\.jpg$/);
});

// Owner, 2026-12-18: "make sure all the guides we output have an image thumbnail of an actual product or card ... a requirement
// for any guide or blog we write in the future". A new post without real product photos fails here.
test("blog thumbnails: EVERY post has real product photos, and its link preview is one", () => {
  for (const p of posts()) {
    const ids = BLOG_PHOTOS[p.slug] ?? [];
    assert.ok(ids.length > 0, `${p.slug}: add one to three real product photos to src/content/blog/photos.ts`);
    for (const id of ids) assert.ok(Number.isInteger(id) && id > 0, `${p.slug}: ${id} is a TCGplayer product id`);
    assert.equal(blogOgPhoto(p.slug), blogPhotoUrls(p.slug)[0], `${p.slug}: link preview is its first product photo`);
  }
});

// 22 December 2026: 12 posts pointed at products TCGplayer has no picture of (a broken picture on /blog, the home page and the link
// preview), and both Flesh and Blood guides showed a Dragon Ball box.
test("blog thumbnails: a photo exists, and is of the game the post names", () => {
  const { products, sets } = JSON.parse(fs.readFileSync("data/public/catalog.json", "utf8")) as { products: { id: number; name: string; image: string | null; setId: number }[]; sets: { id: number; line: string }[] };
  const byId = new Map(products.map((p) => [p.id, p]));
  const lineOf = new Map(sets.map((s) => [s.id, s.line]));
  const GAMES: [RegExp, string[]][] = [
    [/flesh-and-blood/, ["fab"]], [/star-wars-unlimited/, ["swu"]], [/weiss-schwarz/, ["ws"]], [/lorcana/, ["lor"]], [/magic-star-trek/, ["mtg"]],
    [/pokemon/, ["pkm"]], [/yu-gi-oh/, ["ygo"]], [/dragon-ball/, ["dbs", "fw"]], [/fusion-world/, ["fw"]], [/digimon/, ["dg"]], [/union-arena/, ["ua"]],
  ];
  for (const [slug, ids] of Object.entries(BLOG_PHOTOS)) {
    const games = GAMES.filter(([re]) => re.test(slug)).flatMap(([, lines]) => lines);
    for (const id of ids) {
      const p = byId.get(id); // a single card, or a product no longer listed, is not in the catalogue
      if (!p) continue;
      assert.ok(p.image, `${slug}: TCGplayer has no picture of ${id} (${p.name}); pick a product or card that has one`);
      if (games.length) assert.ok(games.includes(lineOf.get(p.setId)!), `${slug}: ${p.name} is another game's product`);
    }
  }
});
