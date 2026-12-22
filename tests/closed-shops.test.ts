// 2026-12-22: Larry's Game Store ("We are currently doing in-store pickup only. We are not shipping any orders.") was the cheapest shop
// on 127 products here and named in the first line of the Flowing Fists pre-order page. DexCompare and MTG Compare read the shops' own
// words and publish the list; every row of a listed shop is sold out here, whichever sister or crawl it came from.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { closedShopHosts, dailyClosedHosts, sellOutClosedShops, SISTERS } from "@/lib/import/sisters";
import type { Offer, StoreConfig } from "@/lib/site-types";

const now = new Date("2026-12-22T16:00:00Z");

test("the closed shops of both sister sites are read by host, for three days, and a missing list closes nobody", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "closed-"));
  const write = (id: string, stores: { key: string; base: string }[], closed?: unknown) => {
    const src = SISTERS.find((s) => s.id === id)!;
    const dir = path.join(root, src.dir);
    fs.mkdirSync(path.join(dir, src.data), { recursive: true });
    fs.mkdirSync(path.dirname(path.join(dir, src.stores)), { recursive: true });
    fs.writeFileSync(path.join(dir, src.stores), JSON.stringify(stores));
    if (closed) fs.writeFileSync(path.join(dir, src.data, "closed-shops.json"), JSON.stringify(closed));
  };
  write("dex", [{ key: "columbus", base: "https://www.columbus.example/" }, { key: "open", base: "https://open.example" }]);
  assert.deepEqual([...closedShopHosts(root, now)], [], "no list published yet");
  write("dex", [{ key: "columbus", base: "https://www.columbus.example/" }, { key: "open", base: "https://open.example" }], { columbus: "2026-12-22T09:50:00Z", gone: "2026-12-22T09:50:00Z" });
  write("mtg", [{ key: "larrys", base: "https://larrys.example" }, { key: "old", base: "https://old.example" }], { larrys: "2026-12-22T09:10:00Z", old: "2026-12-19T09:10:00Z" });
  assert.deepEqual([...closedShopHosts(root, now)].sort(), ["columbus.example", "larrys.example"]);
});

test("RiftCompare's daily list covers the shops neither sister reads", () => {
  const says = (at: string, posts?: string[]) => ({ at, says: "All orders placed on this website are for in store or curbside pickup only.", posts });
  const today = "2026-12-22T13:00:00Z";
  // Game Grid Lehi: "We are only able to ship TCG singles at this time." Its boxes led 37 products here.
  const file = { at: today, read: 1600, shops: { "redclawgaming.com": says(today), "old.example": says("2026-12-19T09:10:00Z"), "store.gglehi.com": says(today, ["singles"]), "boxes.example": says(today, ["sealed"]) } };
  assert.deepEqual(dailyClosedHosts(file, now), ["redclawgaming.com", "store.gglehi.com"], "an entry over 72 hours old is forgotten");
  assert.deepEqual(dailyClosedHosts(null, now), [], "a list that cannot be read closes nobody");
});

test("every row of a closed shop is sold out, and no other shop's row changes", () => {
  const store = (key: string, base: string) => ({ key, name: key, base, market: "US", collections: [], kind: "sealed" }) as StoreConfig;
  const row = (source: string, cents: number) => ({ source, market: "US", currency: "USD", cents, inStock: true, url: "https://x.example/p", title: "" }) as Offer;
  const offers = new Map([[1, [row("larrys", 9997), row("open", 12999)]], [2, [row("larrys", 497)]]]);
  const res = { offers, stores: [store("larrys", "https://www.larrys.example"), store("open", "https://open.example")] };
  assert.deepEqual(sellOutClosedShops(res, new Set(["larrys.example"])), ["larrys"]);
  assert.deepEqual([...offers.values()].map((l) => l.map((o) => o.inStock)), [[false, true], [false]]);
  assert.deepEqual(sellOutClosedShops(res, new Set()), []);
});
