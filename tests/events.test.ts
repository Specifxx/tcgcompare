// Shop tickets read as events (lib/events, 2027-01-02). Titles are real ones from shops' public catalogues.
import test from "node:test";
import assert from "node:assert/strict";
import { cleanName, readEvents, type EventListing } from "../src/lib/events/parse";
import { assemble, type ShopRow } from "../src/lib/events/assemble";

const TODAY = "2027-01-02";
const v = (title = "Default Title", price = "10.00", available = true) => ({ title, price, available });
const read = (title: string, market: Parameters<typeof readEvents>[1] = "US", more: Partial<EventListing> = {}) =>
  readEvents({ title, collection: "events", published: "2026-12-20T00:00:00Z", variants: [v()], ...more }, market, TODAY);

test("a dated ticket is an event of its own game", () => {
  const r = read("Riftbound - Legacy Pre-Rift - January 23rd 2027 6pm");
  assert.equal(r?.game, "riftbound");
  assert.deepEqual(r?.events.map((e) => [e.date, e.kind, e.open]), [["2027-01-23", "prerelease", true]]);
  assert.equal(r?.events[0].time, "18:00");
  assert.equal(read("Disney Lorcana | Hyperia City Set Championship 30 January 2027", "UK")?.events[0].kind, "competitive");
});

test("each option with its own day is its own event, and a sold-out one says so", () => {
  const r = read("Riftbound: Nexus Nights", "US", { variants: [v("Friday January 8th"), v("Friday January 15th", "10.00", false)] });
  assert.deepEqual(r?.events.map((e) => [e.date, e.open]), [["2027-01-08", true], ["2027-01-15", false]]);
});

test("a date we cannot be sure of is refused", () => {
  assert.equal(read("Riftbound Legacy Pre-Rift 01/02/2027", "CA")?.events.length ?? 0, 0, "day or month first");
  assert.equal(read("Riftbound Nexus Night Monday January 23 2027")?.events.length ?? 0, 0, "23 January 2027 is a Saturday");
  assert.equal(read("Riftbound Legacy Pre-Rift")?.events.length ?? 0, 0, "no date at all");
  assert.equal(read("Riftbound Nexus Night January 1 2026")?.events.length ?? 0, 0, "over");
  assert.equal(read("Riftbound Nexus Nights Jan 2-30")?.events.length ?? 0, 0, "a run of days");
});

test("the day comes first outside North America", () => {
  assert.equal(read("Riftbound Nexus Night 05/02/2027", "UK")?.events[0].date, "2027-02-05");
  assert.equal(read("Riftbound Nexus Night 02/05/2027", "US")?.events[0].date, "2027-02-05");
});

test("products, online events, the video game and two games at once are refused", () => {
  for (const t of [
    "League of Legends Riftbound TCG: Legacy - Pre Rift Event Kit January 23 2027",
    "Nauctis prerelease kit January 23 2027",
    "Magic Commander Night ONLINE January 23 2027",
    "Pokemon VCG - League Challenge January 23 2027",
    "Magic / Pokemon / Yu-Gi-Oh Trade Night January 23 2027",
  ]) assert.equal(read(t)?.events.length ?? 0, 0, t);
});

test("names lose the date and the ticket words, not the event", () => {
  assert.equal(cleanName("Lorcana - January - Weekly Tournament Entry Fee", "US"), "Lorcana - January - Weekly Tournament");
  assert.equal(cleanName("Disney Lorcana - Weekly Event Entry", "US"), "Disney Lorcana - Weekly Event");
  assert.equal(cleanName("One Piece Pirates Party 2027 Vol.1 Constructed 1v1 | EVENT ENTRY", "AU"), "One Piece Pirates Party 2027 Vol.1 Constructed 1v1");
  assert.equal(cleanName("EVENT - Magic the Gathering - Pauper Swiss", "AU"), "Magic the Gathering - Pauper Swiss");
  assert.equal(cleanName("Pokemon Liga Cup - Teilnahme", "EU"), "Pokemon Liga Cup");
  assert.equal(cleanName("Salisbury] PKM Flowing Fists Pre-release 24/1/2027", "AU"), "Salisbury: PKM Flowing Fists Pre-release");
  assert.equal(cleanName("Pokemon TCG: Flowing Fists Prerelease [January 24th @ Noon]", "US"), "Pokemon TCG: Flowing Fists Prerelease");
  assert.equal(cleanName("One Piece EB-06 Pre-Release-Event – 30.01.2027 (16:00 Uhr)", "EU"), "One Piece EB-06 Pre-Release-Event");
  assert.equal(cleanName("Riftbound - Legacy Pre-Rift - SEAT REGISTRATION", "AU"), "Riftbound - Legacy Pre-Rift");
  assert.equal(cleanName("One Piece Card Game EB-06 Release Event Event | EVENT", "AU"), "One Piece Card Game EB-06 Release Event");
  assert.equal(cleanName("Pokemon TCG Weekly Tournament Fee", "US"), "Pokemon TCG Weekly Tournament");
  assert.equal(cleanName("Cyberpunk Night City Brawl 1/5/2027", "US"), "Cyberpunk Night City Brawl");
  assert.equal(cleanName("$1K Two-Headed Giant cEDH Tournament", "US"), "$1K Two-Headed Giant cEDH Tournament");
  assert.equal(cleanName("Lorcana Set 14 Setmeisterschaft - 9.1.2027 ab 17:00 Uhr", "EU"), "Lorcana Set 14 Setmeisterschaft");
  assert.equal(cleanName("Magic: The Gathering - Nauctis: The Sunken Realm Prerelease on January 24th 2027", "US"), "Magic: The Gathering - Nauctis: The Sunken Realm Prerelease");
});

test("one shop on two domains shows once; an unread shop keeps its events three days", () => {
  const shop = (key: string, readOn: string): ShopRow => ({ key, name: key, base: `https://${key}.example`, market: "US", city: "Austin", province: "Texas", country: "US", currency: "USD", read: readOn });
  const row = { g: "riftbound" as const, id: 7, d: "2027-01-23", t: null, n: "Legacy Pre-Rift", k: "prerelease" as const, p: 3000, open: true, h: "x" };
  const first = assemble({ today: TODAY, now: `${TODAY}T05:00:00Z`, shops: [shop("a", TODAY), shop("b", TODAY)], rows: [{ ...row, s: "a" }, { ...row, s: "b" }], readNow: new Set(["a", "b"]), last: new Map() });
  assert.equal(first.get("riftbound")!.events.length, 1);
  const again = (today: string) => assemble({ today, now: `${today}T05:00:00Z`, shops: [shop("a", TODAY)], rows: [], readNow: new Set(), last: first }).get("riftbound")!.events.length;
  assert.equal(again("2027-01-04"), 1);
  assert.equal(again("2027-01-08"), 0);
});
