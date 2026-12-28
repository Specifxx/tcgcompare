import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SITE } from "@/site.config";

// Every site links the whole Compare Empire family from its footer (owner,
// 2026-10-27): the other sites (eleven or more), each once (WargameCompare and FigureCompare joined 2026-10-28, Cyberpunk Compare 2026-11-01, BandaiCompare 2026-11-03), over https, never itself,
// with a descriptive anchor (the words a searcher types) rather than the brand.
test("sister sites: the eleven or more others, once each, with descriptive anchors", () => {
  const hosts = SITE.sisterSites.map((s) => new URL(s.url).host);
  assert.ok(SITE.sisterSites.length >= 8); // YGO Compare merged here 2026-12-09
  // Owner, 2026-11-17 (Grok growth report, item 9): no link to a site on the other side of the network (perfume, K-beauty,
  // car parts, cameras, figures, sports cards, tech); card sites and WargameCompare only.
  assert.ok(!hosts.some((h) => /figurecompare|camcompare|compareempire|sportscardcompare|scentcompare|kaeyoung|motorcompare/.test(h)), "no non-TCG site");
  assert.equal(new Set(hosts).size, hosts.length, "no site twice");
  for (const s of SITE.sisterSites) {
    assert.equal(new URL(s.url).protocol, "https:", s.name);
    assert.notEqual(s.name, SITE.name, "never this site itself");
    assert.match(s.anchor ?? "", /prices$/, `${s.name}: anchor says what it compares`);
    // Owner, 2026-11-02: never tie a sister site to one country ("Australian
    // tech prices" for a site that compares US and UK stores too).
    assert.doesNotMatch(`${s.anchor} ${s.game}`, /\b(Australian|Aussie|American|British|Canadian|Australia only|AU only)\b/i, `${s.name}: region-neutral`);
  }
});

// The footer (2026-11-08): one link to /our-sites, which lists every other site once by plain name; no
// site-wide links to our own sites, never KaeYoung.
test("footer: one link to /our-sites, which lists the other family sites", async () => {
  const { FAMILY_SITES } = await import("@/lib/family-network");
  const fs = await import("node:fs");
  const footer = fs.readFileSync("src/components/Footer.tsx", "utf8");
  assert.match(footer, /href="\/our-sites"/);
  assert.doesNotMatch(footer, /footerSisters|NETWORK_PAGE|href="https?:\/\//, "no external site links in the footer");
  const page = fs.readFileSync("src/app/our-sites/page.tsx", "utf8");
  assert.match(page, /FAMILY_SITES\.filter\(\(s\) => s\.id !== SITE\.family\.id && !SITE\.family\.merged\?\.includes\(s\.id\) && sameSide\(SITE\.family\.id, s\.id\)\)/);
  // One site per game (owner, 2026-12-28): links between our own sites are for people; Google does not count them.
  assert.match(page, /href=\{s\.url\} rel="noopener nofollow"/);
  assert.doesNotMatch(page, /sponsored/);
  assert.ok(FAMILY_SITES.length >= 10 && !FAMILY_SITES.some((s) => /kaeyoung/i.test(s.url)));
});

test("footer carries the TCGplayer data notice (TCGplayer API terms, 2026-11-17)", async () => {
  const fs = await import("node:fs");
  assert.ok(fs.readFileSync("src/components/Footer.tsx", "utf8").includes("This product uses TCGplayer data but is not endorsed or certified by TCGplayer."));
});

// BandaiCompare (owner, 2026-11-26) and YGO Compare (owner, 2026-12-09) merged into TCG Prices: its games are our game hubs, so it is never listed,
// searched or tiled here as a sister, and the family sync never copies its feed.
test("BandaiCompare is merged here; YGO Compare is a sister again", async () => {
  const { SITE } = await import("@/site.config");
  assert.deepEqual(SITE.family.merged, ["bandai"]);
  // YGO Compare is its own site again (owner, 2026-12-18): a sister, its in-stock sets still read here.
  assert.deepEqual(SITE.family.wideSisters, ["ygo"]);
  assert.ok(SITE.sisterSites.some((s) => s.url === "https://ygocompare.com"));
  assert.ok(!SITE.sisterSites.some((s) => /bandai/i.test(s.url)));
  const sync = fs.readFileSync(path.join(process.cwd(), "scripts/family-sync.ts"), "utf8");
  assert.match(sync, /clusterIds\(SITE\.family\.id\)\.filter\(\(id\) => !SITE\.family\.merged\?\.includes\(id\)\)/);
});
