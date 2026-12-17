import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { cleanDaily, expandDaily, spikeFlags } from "../src/lib/data-product/clean";
import { keyTier, verifyJwt, KEY_AUDIENCE, KEY_ISSUER, NEW_KEY_GRACE_S } from "../src/lib/data-product/keys";

// TCG Prices Data (DECISIONS.md "TCG Prices Data", owner 2026-12-17).

test("a one-day wrong price is flagged as a spike, a held move is kept", () => {
  const flat = Array(10).fill(10000);
  const spiky = [...flat, 2500, ...flat];
  const f = spikeFlags(spiky);
  assert.equal(f[10], true);
  assert.equal(f.filter(Boolean).length, 1);
  const moved = [...flat, ...Array(10).fill(14000)];
  assert.equal(spikeFlags(moved).some(Boolean), false, "a price that stays is a real move");
  const fourDays = [...flat, 30000, 30000, 30000, 30000, ...flat];
  assert.equal(spikeFlags(fourDays).some(Boolean), false, "more than three days is not a spike");
});

test("out of stock days are labelled, spikes keep raw and lose clean", () => {
  const day0 = 20500;
  const series: [number, number][] = [[day0, 5000], [day0 + 8, 900], [day0 + 9, 5000], [day0 + 15, 0], [day0 + 17, 5000]];
  const pts = cleanDaily(series, day0 + 20);
  assert.equal(pts.length, 21);
  const spike = pts[8];
  assert.equal(spike.flag, "spike");
  assert.equal(spike.raw, 900);
  assert.equal(spike.clean, null);
  assert.equal(pts[15].flag, "out_of_stock");
  assert.equal(pts[20].clean, 5000);
  assert.equal(expandDaily(series, day0 + 20, day0 + 18).length, 3);
});

function keypair() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ed25519");
  const jwk = { ...(publicKey.export({ format: "jwk" }) as crypto.JsonWebKey), kid: "k1" };
  const sign = (claims: object) => {
    const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const head = enc({ alg: "EdDSA", kid: "k1" });
    const body = enc(claims);
    return `${head}.${body}.${crypto.sign(null, Buffer.from(`${head}.${body}`), privateKey).toString("base64url")}`;
  };
  return { jwks: { keys: [jwk] }, sign };
}

test("keys verify against RiftCompare's public key and its live list", () => {
  const { jwks, sign } = keypair();
  const now = Date.now();
  const iat = Math.floor(now / 1000) - 3 * 86400;
  const good = sign({ iss: KEY_ISSUER, aud: KEY_AUDIENCE, use: "data-api", tier: "analyst", h: "abc", iat });
  const c = verifyJwt(good, jwks, now);
  assert.ok(c);
  assert.equal(keyTier(c, { abc: "pro" }, now), "pro", "the live list's tier wins (an upgrade)");
  assert.equal(keyTier(c, {}, now), null, "a cancelled plan stops");
  assert.equal(keyTier(c, null, now), "analyst", "never lock out a payer when the list can't be read");
  const fresh = verifyJwt(sign({ iss: KEY_ISSUER, aud: KEY_AUDIENCE, use: "data-api", tier: "pro", h: "new", iat: Math.floor(now / 1000) - 60 }), jwks, now);
  assert.equal(keyTier(fresh, {}, now), "pro", `a key under ${NEW_KEY_GRACE_S / 3600} hours old works before the list catches up`);
  assert.equal(verifyJwt(sign({ iss: "https://evil.example", aud: KEY_AUDIENCE, use: "data-api" }), jwks, now), null);
  assert.equal(verifyJwt(good.slice(0, -4) + "AAAA", jwks, now), null, "a tampered key fails");
  const other = keypair();
  assert.equal(verifyJwt(other.sign({ iss: KEY_ISSUER, aud: KEY_AUDIENCE, use: "data-api", tier: "pro", h: "x" }), jwks, now), null);
  const pass = verifyJwt(sign({ iss: KEY_ISSUER, aud: KEY_AUDIENCE, use: "data-report", report: "pokemon-2026-12", h: "x" }), jwks, now);
  assert.equal(keyTier(pass, { x: "pro" }, now), null, "a report pass is not a key");
});

test("the paid data never carries TCGplayer, eBay or Amazon prices or store names", () => {
  const src = fs.readFileSync("src/lib/data-product/dataset.ts", "utf8");
  assert.match(src, /storeLowsOf/);
  for (const ref of ["historyOf(", "refCents(", "summaryOf(", "priceOf("]) assert.ok(!src.includes(ref), `dataset.ts must not read ${ref} (TCGplayer or mixed prices)`);
  const lows = fs.readFileSync("src/lib/import/store-lows.ts", "utf8");
  assert.match(lows, /o\.source === "ebay" \|\| o\.source === "tcgplayer" \|\| o\.source === "amazon"/);
});

test("keyed endpoints are never cached; the free list is a static file", () => {
  for (const f of ["history/[id]", "export/[game]", "me", "report/[id]"]) {
    const src = fs.readFileSync(`src/app/api/data/v1/${f}/route.ts`, "utf8");
    assert.match(src, /force-dynamic/, f);
  }
  assert.match(fs.readFileSync("src/lib/data-product/auth.ts", "utf8"), /private, no-store/);
  assert.match(fs.readFileSync("src/app/api/data/v1/products.json/route.ts", "utf8"), /force-static/);
});
