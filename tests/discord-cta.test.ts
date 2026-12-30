import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SITE } from "../src/site.config";

// The Discord hub (owner, 2026-11-20): this site's own invite, shown with a reason, under the price table and in the footer.
test("the Discord box links this site's own hub invite, never above a price", () => {
  assert.match(SITE.discordInvite ?? "", /^https:\/\/discord\.gg\/[A-Za-z0-9]+$/);
  const page = readFileSync("src/app/card/[slug]/page.tsx", "utf8");
  assert.match(page, /<div className="pp-o10[^"]*">[\s\S]*?<DiscordCta/, "last in the left column, and last of all on a phone (styles/shop.css `.pp-o*`)");
  assert.match(page, /<section id="prices" className="pp-o6/);
  assert.match(readFileSync("src/components/Footer.tsx", "utf8"), /<DiscordCta href=\{SITE\.discordInvite\}/);
  assert.match(readFileSync("src/components/DiscordCta.tsx", "utf8"), /Restock and price-drop alerts/);
});

// Game rooms on the product page (2026-12-01): the box names the game's own room, else #more-tcgs.
test("the product page's Discord box names the game's own hub room", async () => {
  const { hubRoomOf } = await import("../src/components/DiscordCta");
  assert.deepEqual(hubRoomOf("pkm"), { room: "pokemon", own: true });
  assert.deepEqual(hubRoomOf("pkj"), { room: "pokemon", own: true });
  assert.deepEqual(hubRoomOf("op"), { room: "one-piece", own: true });
  assert.deepEqual(hubRoomOf("mtg"), { room: "magic", own: true });
  assert.deepEqual(hubRoomOf("ac"), { room: "more-tcgs", own: false });
  assert.deepEqual(hubRoomOf(null), { room: "more-tcgs", own: false });
  assert.match(readFileSync("src/app/card/[slug]/page.tsx", "utf8"), /<DiscordCta href=\{SITE\.discordInviteRoomBox \?\? SITE\.discordInvite\} game=\{lineOfSet\(set\)\}/);
  // Its own invite, so the room-name box's joins count apart from the footer and the emails (2026-12-01).
  assert.match(SITE.discordInviteRoomBox ?? "", /^https:\/\/discord\.gg\/[A-Za-z0-9]+$/);
  assert.notEqual(SITE.discordInviteRoomBox, SITE.discordInvite);
});

test("Deal Planet is folded into the hub (2026-12-08): no site links it, and its line could only ever be the footer's", () => {
  assert.equal(SITE.dealPlanetInvite, undefined);
  assert.match(readFileSync("src/components/Footer.tsx", "utf8"), /also=\{SITE\.dealPlanetInvite\}/);
  assert.doesNotMatch(readFileSync("src/app/card/[slug]/page.tsx", "utf8"), /dealPlanet/);
});
