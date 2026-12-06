// Regression for the header search (owner bug, 6 Dec 2026): the dropdown inherited the squeezed field's width, so on a laptop it
// was 141px and on a phone 87px, with product names cut to nothing. The header's panel must not be sized by the field, and the
// phone header must give the field room while it is typed in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("header search panel is sized by the viewport, not the field", () => {
  const box = read("src/components/SearchBox.tsx");
  assert.match(box, /size === "sm" \? "fixed inset-x-3/, "phone sheet under the header");
  assert.match(box, /lg:w-\[28rem\]/, "desktop panel is a fixed 28rem, not the field width");
});

test("header search field keeps room on desktop", () => {
  assert.match(read("src/components/Header.tsx"), /hdr-search min-w-0 flex-1 lg:ml-auto lg:min-w-\[14rem\]/);
});

test("phone header steps aside while the search is focused", () => {
  assert.match(read("src/app/globals.css"), /\.page:has\(\.hdr-search input:focus\) > :not\(\.hdr-search\)/);
});

test("Singles sits in the top navigation next to Sealed, on desktop and phone", () => {
  assert.match(read("src/components/Header.tsx"), /href: "\/singles", label: "Singles"/);
  assert.match(read("src/lib/nav.ts"), /href: "\/singles", label: "Singles"/);
});
