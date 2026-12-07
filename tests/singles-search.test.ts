import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { singleRows, singlesCardHref, singlesGameName, singlesSearchApi, singlesSearchPage, SINGLES_SHOWN } from "@/lib/singles-search";
import type { OpenHit } from "@/lib/card-collection";

const hit = (o: Partial<OpenHit> = {}): OpenHit => ({ game: "pokemon", set: "me-30th-celebration", setName: "ME: 30th Celebration", s: "pikachu-ex-150-128", n: "Pikachu ex", no: "150/128", v: 4512, id: 600001, img: "https://tcgplayer-cdn.tcgplayer.com/product/600001_200w.jpg", ...o });

test("a card links to its page in the singles app", () => {
  assert.equal(singlesCardHref(hit()), "/singles/pokemon/me-30th-celebration/pikachu-ex-150-128");
  assert.equal(singlesCardHref(hit({ s: "../x" })), null);
  assert.equal(singlesCardHref(hit({ game: "" })), null);
});

test("rows carry TCGplayer's market price only when there is one, and stop at the cap", () => {
  const rows = singleRows([hit(), hit({ s: "a", v: 0 }), ...Array.from({ length: 10 }, (_, i) => hit({ s: `c${i}` }))]);
  assert.equal(rows.length, SINGLES_SHOWN);
  assert.equal(rows[0].price, "$45.12");
  assert.equal(rows[0].name, "Pikachu ex (150/128)");
  assert.equal(rows[0].sub, "ME: 30th Celebration · Pokémon");
  assert.equal(rows[1].price, null);
});

test("unknown games read in title case; queries are trimmed and encoded", () => {
  assert.equal(singlesGameName("star-wars-unlimited"), "Star Wars Unlimited");
  assert.equal(singlesSearchApi("  Luffy OP01 "), "/singles/api/open/search?q=luffy%20op01");
  assert.equal(singlesSearchPage("Luffy & co"), "/singles/search?q=Luffy%20%26%20co");
});

test("the search page draws the singles section", () => {
  const src = readFileSync("src/components/SearchResults.tsx", "utf8");
  assert.match(src, /<SinglesHits q=\{q\} \/>/);
});
