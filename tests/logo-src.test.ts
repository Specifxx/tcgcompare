// The logo's address carries the file's version, so no browser keeps an old mark (src/lib/logo-src.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { LOGO_SRC, LOGO_VERSION } from "../src/lib/logo-src";

test("LOGO_VERSION is the icon's own hash, and both copies of the icon are the same file", () => {
  const app = readFileSync("src/app/icon.svg");
  assert.equal(LOGO_VERSION, createHash("sha256").update(app).digest("hex").slice(0, 8), "icon.svg changed: update LOGO_VERSION");
  assert.ok(readFileSync("public/icon.svg").equals(app), "public/icon.svg and src/app/icon.svg differ");
});

test("every place that names the logo uses the versioned address", () => {
  for (const f of ["src/components/Logo.tsx", "src/app/page.tsx", "src/app/about/page.tsx", "src/app/blog/[slug]/page.tsx", "src/app/manifest.ts"]) {
    const src = readFileSync(f, "utf8");
    assert.ok(src.includes("LOGO_SRC"), `${f} should use LOGO_SRC`);
    assert.ok(!/["'`(]\/icon\.svg["'`)]/.test(src) && !src.includes("}/icon.svg"), `${f} names the bare /icon.svg`);
  }
  assert.match(LOGO_SRC, /^\/icon\.svg\?v=[0-9a-f]{8}$/);
});
