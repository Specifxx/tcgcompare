// /ig, the Instagram link-in-bio page (owner, 2026-11-29): seasonal first link, every link tagged and on this site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dealsLink, igItems, IG_GAMES, tagged } from "../src/lib/instagram-bio";

test("the first link follows the season", () => {
  assert.equal(dealsLink("2026-11-29").href, "/black-friday");
  assert.equal(dealsLink("2026-12-10").title, "Christmas gift deals");
  assert.equal(dealsLink("2026-12-27").href, "/boxing-day");
  assert.equal(dealsLink("2027-01-05").href, "/january-sales");
  assert.equal(dealsLink("2027-03-01").href, "/sealed");
});

test("every link is tagged for Instagram and stays on this site", () => {
  const all = [...igItems("2026-11-29", new Date("2026-11-29T00:00:00Z")).map((i) => tagged(i.href, i.slot)), ...IG_GAMES.map((g) => tagged(`/games/${g.slug}`, g.slot))];
  for (const u of all) {
    assert.ok(u.startsWith("/"), u);
    assert.match(u, /utm_source=instagram&utm_medium=social&utm_campaign=bio&utm_content=\w+/);
  }
});

test("the giveaway rolls to the next round, then drops off after the last closes", () => {
  assert.ok(igItems("2026-11-29", new Date("2026-12-01T00:00:00Z")).some((i) => i.slot === "giveaway"));
  assert.ok(igItems("2026-12-20", new Date("2026-12-20T00:00:00Z")).some((i) => i.slot === "giveaway" && /Charizard/.test(i.title)));
  assert.ok(!igItems("2027-02-20", new Date("2027-02-20T00:00:00Z")).some((i) => i.slot === "giveaway"));
});
