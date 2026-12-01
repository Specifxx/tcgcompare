import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import robots from "@/app/robots";

// The singles live on tcgprices.app/singles (owner, 2026-12-01; DECISIONS.md "Singles move onto tcgprices.app"): every /singles
// path is proxied to the singles app, which answers under its own basePath /singles (Specifxx/tcgsinglesdb next.config.js).
const cfg = require(path.join(process.cwd(), "next.config.js"));

test("every /singles path, and nothing else, is proxied to the singles app's /singles", async () => {
  const rw = await cfg.rewrites();
  const list = Array.isArray(rw) ? rw : [...(rw.beforeFiles ?? []), ...(rw.afterFiles ?? []), ...(rw.fallback ?? [])];
  const singles = list.filter((r: { source: string }) => r.source.startsWith("/singles"));
  assert.deepEqual(singles.map((r: { source: string }) => r.source).sort(), ["/singles", "/singles/:path*"]);
  for (const r of singles) assert.match(r.destination, /^https:\/\/tcgsinglesdb\.com\/singles(\/:path\*)?$/);
});

test("robots lists the singles sitemap and keeps their API, out-links and search uncrawled", () => {
  const r = robots();
  assert.ok((r.sitemap as string[]).some((s) => s.endsWith("/singles/sitemap.xml")));
  const star = (Array.isArray(r.rules) ? r.rules : [r.rules]).find((x) => x.userAgent === "*")!;
  for (const p of ["/singles/api/", "/singles/out/", "/singles/search"]) assert.ok((star.disallow as string[]).includes(p), p);
});
