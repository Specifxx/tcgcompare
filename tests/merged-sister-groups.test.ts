// A merged engine sister (YGO Compare, 2026-12-09): every TCGplayer group it has a store in stock for is read by our
// import even when the set is older than groupMaxAgeMonths, so each product the merged site priced keeps a twin here.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { mergedSisterGroups } from "@/lib/import/sisters";

test("a merged engine sister's in-stock store groups are kept; eBay-only, sold-out and unmerged ones are not", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "msg-"));
  const ygo = path.join(root, "ygocompare", "data/public/prices");
  const lor = path.join(root, "lorcanacompare", "data/public/prices");
  fs.mkdirSync(ygo, { recursive: true });
  fs.mkdirSync(lor, { recursive: true });
  fs.writeFileSync(path.join(ygo, "101.json"), JSON.stringify({ "1": { o: [["ebay", 5000, 1], ["shop-au", 9000, 1]] } }));
  fs.writeFileSync(path.join(ygo, "102.json"), JSON.stringify({ "2": { o: [["ebay", 5000, 1], ["tcgplayer", 4000, 1]] } }));
  fs.writeFileSync(path.join(ygo, "103.json"), JSON.stringify({ "3": { o: [["shop-au", 9000, 0]] } }));
  fs.writeFileSync(path.join(ygo, "104.json"), "not json");
  fs.writeFileSync(path.join(lor, "201.json"), JSON.stringify({ "4": { o: [["shop-au", 9000, 1]] } }));
  assert.deepEqual([...mergedSisterGroups(root, ["ygo"])], [101]);
  assert.deepEqual([...mergedSisterGroups(root, [])], []);
  assert.deepEqual([...mergedSisterGroups(undefined, ["ygo"])], []);
});
