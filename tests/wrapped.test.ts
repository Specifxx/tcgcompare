import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pickPersona, wrappedModel, wrappedPhase, WRAPPED_CLOSES, WRAPPED_OPENS, type WrappedStats } from "../src/lib/wrapped-card";
import { collectionWrappedStats } from "../src/lib/wrapped-collection";
import type { ValuedItem } from "../src/lib/vault";

const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const base: WrappedStats = { noun: "cards", units: 10, addedThisYear: 4, valueCents: 10000, currency: "USD" };

test("the window is 18 Dec (Sydney) to the end of 5 Jan (Pacific); ?preview=1 opens it early, never after", () => {
  assert.equal(new Date(WRAPPED_OPENS).toISOString(), "2026-12-17T13:00:00.000Z");
  assert.equal(new Date(WRAPPED_CLOSES).toISOString(), "2027-01-06T08:00:00.000Z");
  assert.equal(wrappedPhase(Date.parse("2026-12-14T00:00:00Z")), "soon");
  assert.equal(wrappedPhase(Date.parse("2026-12-14T00:00:00Z"), true), "open");
  assert.equal(wrappedPhase(Date.parse("2027-01-07T00:00:00Z"), true), "closed");
});

test("persona and tiles come only from the member's own numbers", () => {
  assert.equal(pickPersona({ ...base, sealedShare: 0.8 }).key, "vault");
  const m = wrappedModel({ site: "TCG Prices", host: "tcgprices.app", accent: "#818cf8", stats: base, money: (c) => `$${c / 100}` });
  assert.ok(m.tiles.every((t) => t.label !== "Packs opened" && t.label !== "Biggest riser"));
});

test("collection stats: one market, this year's adds, favourite game from cards, sealed share, risers from the price when added", () => {
  const it = (o: Partial<ValuedItem>): ValuedItem => ({ id: "x", name: "X", href: "/x", market: "US", currency: "USD", addedCents: 0, qty: 1, addedAt: "2026-05-01T00:00:00Z", nowCents: 100, ...o });
  const s = collectionWrappedStats([
    it({ id: "card:pokemon:base:1:Holofoil", name: "Charizard", nowCents: 40000, addedCents: 20000, addedAt: "2026-05-03T00:00:00Z" }),
    it({ id: "card:pokemon:base:2:Normal", name: "Pikachu", qty: 2, nowCents: 500, addedAt: "2026-05-09T00:00:00Z" }),
    it({ id: "card:magic:lea:3:Normal", name: "Bolt", nowCents: 1000, addedAt: "2025-12-01T00:00:00Z" }),
    it({ id: "sealed-1", name: "Box", nowCents: 10000, addedCents: 12000, addedAt: "2026-08-01T00:00:00Z" }),
    it({ id: "sealed-au", name: "AU box", market: "AU", currency: "AUD", nowCents: 99999 }),
  ])!;
  assert.equal(s.currency, "USD");
  assert.equal(s.units, 5);
  assert.equal(s.noun, "items");
  assert.equal(s.addedThisYear, 4);
  assert.equal(s.valueCents, 40000 + 1000 + 1000 + 10000);
  assert.equal(s.top?.name, "Charizard");
  assert.equal(s.riser?.name, "Charizard");
  assert.equal(s.favourite?.name, "Pokémon");
  assert.equal(Math.round((s.sealedShare ?? 0) * 100), 19);
  // paid 20000 + 12000, worth 40000 + 10000
  assert.equal(s.sincePct, 56.3);
  assert.equal(s.busiestMonth, 4);
  assert.equal(collectionWrappedStats([]), null);
});

test("the page is a personal static shell with tracked share events, linked from /collection", () => {
  const page = read("src/app/collection/wrapped/page.tsx");
  assert.match(page, /robots: \{ index: false, follow: false \}/);
  assert.match(page, /force-static/);
  const view = read("src/components/vault/VaultWrapped.tsx");
  for (const e of ["wrapped_view", "wrapped_share", "wrapped_save", "wrapped_cta"]) assert.match(view, new RegExp(`send\\("${e}"`));
  assert.match(view, /send\("brag_share", \{ kind: "wrapped", how \}\)/);
  assert.doesNotMatch(view, /fetch\([^)]*(api|account)/, "the collection never leaves the browser for Wrapped");
  assert.match(read("src/app/collection/page.tsx"), /<VaultWrappedLink \/>/);
});
