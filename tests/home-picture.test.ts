import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SHARE_IMAGE } from "@/lib/site";

// What Reddit, Discord, X and WhatsApp show with a link to the home page, and with every page that has no picture of its own
// (DECISIONS.md, 2026-12-23).

/** Width and height from a JPEG's own frame header. */
function jpegSize(file: Buffer): [number, number] {
  for (let i = 2; i < file.length; i += 2 + file.readUInt16BE(i + 2)) {
    if (file[i + 1] >= 0xc0 && file[i + 1] <= 0xc2) return [file.readUInt16BE(i + 7), file.readUInt16BE(i + 5)];
  }
  throw new Error("this JPEG has no frame header");
}

function checkPicture(path: string, width: number, height: number) {
  const file = fs.readFileSync(path);
  assert.deepEqual(jpegSize(file), [width, height], `${path} is the size the pages declare`);
  assert.ok(file.length < 600 * 1024, `${path} is under the 600 KB WhatsApp shows`);
}

test("the home page's link picture is one file that every app can show", () => {
  checkPicture("src/app/opengraph-image.jpg", SHARE_IMAGE.width, SHARE_IMAGE.height);
  assert.ok(fs.readFileSync("src/app/opengraph-image.jpg").equals(fs.readFileSync("src/app/twitter-image.jpg")), "X shows the same picture as the others");
  assert.equal(fs.readFileSync("src/app/opengraph-image.alt.txt", "utf8"), fs.readFileSync("src/app/twitter-image.alt.txt", "utf8"));
});
