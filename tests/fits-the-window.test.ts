import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// No page is wider than its window (2026-12-22, found by opening every kind of live page at 13 widths). A page that scrolls sideways puts
// a price or a buy link outside the screen, and nothing else in the checks notices.
const files = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.tsx$/.test(e.name) ? [path.join(dir, e.name)] : []));

test("a phone's grid never lets one long word or button widen the page", () => {
  // `1fr` means "at least as wide as my longest word"; minmax(0,1fr) shrinks.
  const wide: string[] = [];
  for (const f of files("src")) {
    for (const [cls, tracks] of fs.readFileSync(f, "utf8").matchAll(/["`][^"`\n]*(?<![\w:-])grid-cols-\[([^\]]+)\][^"`\n]*["`]/g)) {
      // A table's head that only a wider screen shows ("hidden … sm:grid") is no phone's grid.
      if (/(?:^|_)[\d.]*fr(?:_|$)/.test(tracks) && !/["`\s]hidden\s/.test(cls)) wide.push(`${f}: ${tracks}`);
    }
  }
  assert.deepEqual(wide, []);
});

test("the sale list and the data page's credit line keep to the screen on a phone", () => {
  // A bare `grid` has one column as wide as its widest row: the email box in the list made the sale pages 15px wider than a 320px phone.
  assert.match(fs.readFileSync("src/components/SaleDeals.tsx", "utf8"), /<ol className="mt-4 grid grid-cols-1 gap-2">/);
  // The credit line is one long piece of code: 10px over at 360px.
  assert.match(fs.readFileSync("src/app/data/page.tsx", "utf8"), /<code className="break-words">\{c\.attributionHtml\}<\/code>/);
});
