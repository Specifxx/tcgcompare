import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import robots from "@/app/robots";
const NEXT_CONFIG_PATH = "../next.config.js";

// The singles live on tcgprices.app/singles (owner, 2026-12-01). Since 2026-12-08 (owner: "kill tcgsinglesdb entirely ... give the
// domain to tcgprices") nothing is proxied to the old singles app: every /singles route is this app's own, and the old
// tcgsinglesdb.com domain, attached to this project, 301s to the same path here (its open card API still answers there).
const cfg = require(path.join(process.cwd(), "next.config.js"));
const fs = require("node:fs");

test("nothing under /singles is proxied to the old singles app; every route it served is this app's", async () => {
  const rw = await cfg.rewrites();
  const list = Array.isArray(rw) ? rw : [...(rw.beforeFiles ?? []), ...(rw.afterFiles ?? []), ...(rw.fallback ?? [])];
  for (const r of list) assert.ok(!/tcgsinglesdb/.test(r.destination), r.destination);
  for (const f of [
    "src/app/singles/page.tsx", "src/app/singles/search/page.tsx", "src/app/singles/[game]/page.tsx", "src/app/singles/[game]/[set]/page.tsx", "src/app/singles/[game]/[set]/[card]/page.tsx",
    "src/app/singles/scan/page.tsx", "src/app/singles/sell/page.tsx", "src/app/singles/sell/list/page.tsx", "src/app/singles/out/tcgplayer/route.ts",
    "src/app/singles/api/open/search/route.ts", "src/app/singles/api/open/set/[game]/[set]/route.ts", "src/app/singles/api/open/sets/[game]/route.ts",
    "src/app/singles/api/open/history/[game]/[set]/route.ts", "src/app/singles/api/open/group/[id]/route.ts", "src/app/singles/api/scan/match/route.ts",
    "src/app/singles/api/sell/price/route.ts", "src/app/singles/sitemap.xml/route.ts", "src/app/singles/sitemaps/[file]/route.ts",
  ]) assert.ok(fs.existsSync(path.join(process.cwd(), f)), f);
  assert.doesNotMatch(fs.readFileSync("public/sw.js", "utf8"), /const CARD_API = "https:\/\/tcgsinglesdb/);
});

test("the old tcgsinglesdb.com host 301s every URL to tcgprices.app/singles, and keeps its open card API answering", async () => {
  const red = (await cfg.redirects()).filter((r: { has?: { value: string }[] }) => r.has?.some((h) => /tcgsinglesdb/.test(h.value)));
  const to = (p: string) => {
    for (const r of red) {
      const src = r.source === "/" ? /^\/$/ : r.source === "/singles/:path*" ? /^\/singles(?:\/(.*))?$/ : /^\/((?!singles(?:\/|$)|api\/open(?:\/|$)).*)$/;
      const m = src.exec(p);
      if (m) return { status: r.statusCode, dest: r.destination.replace(/:path\*?/, m[1] ?? "").replace(/\/$/, "") };
    }
    return null;
  };
  assert.deepEqual(to("/"), { status: 301, dest: "https://tcgprices.app/singles" });
  assert.deepEqual(to("/pokemon/base-set/charizard-4-102"), { status: 301, dest: "https://tcgprices.app/singles/pokemon/base-set/charizard-4-102" });
  assert.deepEqual(to("/singles/magic/alpha"), { status: 301, dest: "https://tcgprices.app/singles/magic/alpha" });
  assert.equal(to("/api/open/search"), null);
  const rw = await cfg.rewrites();
  assert.ok(rw.beforeFiles.some((r: { source: string; destination: string; has?: unknown[] }) => r.source === "/api/open/:path*" && r.destination === "/singles/api/open/:path*" && r.has));
  // The old app's small pages go to this site's own.
  for (const p of ["/singles/about", "/singles/privacy", "/singles/terms"]) assert.ok((await cfg.redirects()).some((r: { source: string; statusCode?: number }) => r.source === p && r.statusCode === 301), p);
});

test("robots lists the singles sitemap and keeps their API, out-links and search uncrawled", () => {
  const r = robots();
  assert.ok((r.sitemap as string[]).some((s) => s.endsWith("/singles/sitemap.xml")));
  const star = (Array.isArray(r.rules) ? r.rules : [r.rules]).find((x) => x.userAgent === "*")!;
  assert.ok([star.allow].flat().includes("/singles/api/open/group/"), "Google can draw the cards worth pulling");
  for (const p of ["/singles/api/", "/singles/out/", "/singles/search"]) assert.ok((star.disallow as string[]).includes(p), p);
});

test("old /singles/out TCGplayer product links are answered at the edge, untagged, and that route carries no card data", async () => {
  const cfg = (await import(NEXT_CONFIG_PATH)).default as { redirects: () => Promise<{ source: string; destination: string; has?: { value?: string }[] }[]>; experimental: { outputFileTracingExcludes: Record<string, string[]> } };
  const r = (await cfg.redirects()).find((x) => x.source === "/singles/out/tcgplayer");
  assert.ok(r, "edge redirect");
  assert.equal(r!.destination, "https://www.tcgplayer.com/product/:tcgid");
  assert.doesNotMatch(r!.destination, /pxf|impact|sharedid/i);
  const re = new RegExp(`^${r!.has![0].value}$`);
  assert.match("https://www.tcgplayer.com/product/84186?Language=English", re);
  assert.doesNotMatch("https://evil.com/product/1", re);
  assert.deepEqual(cfg.experimental.outputFileTracingExcludes["/singles/out/**"], ["./singles-data/**/*"]);
});
