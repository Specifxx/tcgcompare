import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import robots from "@/app/robots";

// The singles live on tcgprices.app/singles (owner, 2026-12-01), and since 2026-12-07 their pages are this app's own
// (src/app/singles); the scanner, sell desk, open API and assets are still proxied to the singles app's basePath /singles.
const cfg = require(path.join(process.cwd(), "next.config.js"));

test("only the parts of /singles not yet moved are proxied to the singles app; the pages are this app's", async () => {
  const rw = await cfg.rewrites();
  const list = Array.isArray(rw) ? rw : [...(rw.beforeFiles ?? []), ...(rw.afterFiles ?? []), ...(rw.fallback ?? [])];
  const singles = list.filter((r: { source: string }) => r.source.startsWith("/singles"));
  assert.equal(singles.length, 2);
  for (const r of singles) {
    assert.match(r.source, /^\/singles\/:part\(/);
    assert.match(r.destination, /^https:\/\/tcgsinglesdb\.com\/singles\/:part/);
    for (const part of ["scan", "sell", "api", "out", "_next"]) assert.ok(r.source.includes(part), part);
    for (const page of ["search", "pokemon"]) assert.ok(!new RegExp(`[(|]${page}[|)]`).test(r.source), page);
  }
  for (const f of ["src/app/singles/page.tsx", "src/app/singles/search/page.tsx", "src/app/singles/[game]/page.tsx", "src/app/singles/[game]/[set]/page.tsx", "src/app/singles/[game]/[set]/[card]/page.tsx"]) {
    assert.ok(require("node:fs").existsSync(path.join(process.cwd(), f)), f);
  }
});

test("robots lists the singles sitemap and keeps their API, out-links and search uncrawled", () => {
  const r = robots();
  assert.ok((r.sitemap as string[]).some((s) => s.endsWith("/singles/sitemap.xml")));
  const star = (Array.isArray(r.rules) ? r.rules : [r.rules]).find((x) => x.userAgent === "*")!;
  for (const p of ["/singles/api/", "/singles/out/", "/singles/search"]) assert.ok((star.disallow as string[]).includes(p), p);
});
