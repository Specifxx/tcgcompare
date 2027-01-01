import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("the registry listing says what the live server says", () => {
  const s = JSON.parse(readFileSync("server.json", "utf8")) as { name: string; version: string; description: string; remotes: { url: string }[] };
  const src = readFileSync("src/lib/mcp.ts", "utf8");
  assert.equal(s.version, /version: "([^"]+)"/.exec(src)![1], "raise both versions together");
  assert.equal(s.name, "io.github.Specifxx/tcg-prices");
  assert.ok(s.description.length <= 100, "the registry refuses a longer one");
  assert.deepEqual(s.remotes.map((r) => r.url), ["https://tcgprices.app/mcp"]);
});
