// Runs in GitHub Actions every three hours (ops-monitor.yml). Each check
// returns ok / warn / fail. Every result is written to ops-status.json, which the
// workflow publishes on this repo's `ops-status` branch for Empire HQ
// (riftcompare.com/admin/hq) and the one Monday report (owner, 2026-11-02:
// "one Monday email", amber only on the dashboard). Only a FAIL fails the run,
// and a failed run is GitHub's email to the owner: red is the only thing that
// mails. Add a check here for every new scheduled job, API or limit.
import { asiaVerdict } from "../src/lib/asia/verdict";
import { asiaFile } from "../src/lib/asia/data";
import { freshDemand, type AdDemand } from "../src/lib/ad-games";
import adDemand from "../data/ad-demand.json";
import { FAMILY_DIR, FEED_FILE, familyFeeds } from "@/lib/family";
import fs from "node:fs";
import path from "node:path";
import { SITE } from "@/site.config";
import type { Meta } from "@/lib/site-types";
import { SITE_HOST } from "@/lib/site";
import { readKitFile } from "@/lib/kit-store";
import { crawlVerdict } from "@/lib/import/crawl";
import { feedVerdict, type FeedStore } from "@/lib/import/feed";
import { ebayPriceVerdict } from "@/lib/ebay-prices";

type Result = { name: string; status: "ok" | "warn" | "fail"; detail: string };
// The live checks always run. Until 2026-12-22 they waited for a repository variable that was never set, so nothing said that eBay's
// account-deletion notices were being turned away for ten hours on 21 December.
const site = `https://${SITE_HOST}`;

async function check(name: string, fn: () => Promise<Omit<Result, "name">>): Promise<Result> {
  try {
    return { name, ...(await fn()) };
  } catch (e) {
    return { name, status: "fail", detail: (e as Error).message };
  }
}

async function main() {
  const meta = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/public/meta.json"), "utf8")) as Meta;
  const ageH = (Date.now() - new Date(meta.updatedAt).getTime()) / 3_600_000;
  const results = await Promise.all([
    // The Gold and Diamond tools (lib/gold-file.ts, 2026-12-25): people pay for them, so files that stopped being written are red.
    check("Premium tool files", async () => {
      const { readGold } = await import("@/lib/gold-file");
      const f = readGold("US");
      if (!f) return { status: "fail", detail: "no US file: the Premium tool files step of the price job is failing" };
      const days = (Date.now() - Date.parse(f.through)) / 86_400_000;
      return { status: days > 4 ? "fail" : days > 2.5 ? "warn" : "ok", detail: `${f.rows.length} US rows, ${f.through}` };
    }),
    // The shops' event tickets every single-game site's events page copies (events.yml, 2027-01-02). The pages hide the list at 7 days.
    check("Local events", async () => {
      const r = await fetch("https://raw.githubusercontent.com/Specifxx/tcgcompare/events/meta.json", { signal: AbortSignal.timeout(20000) });
      if (!r.ok) return { status: "warn", detail: `the events branch answered HTTP ${r.status}: events.yml has not published` };
      const f = (await r.json()) as { updated: string; counts: Record<string, number> };
      const d = (Date.now() - Date.parse(f.updated)) / 86_400_000;
      const n = Object.values(f.counts).reduce((a, b) => a + b, 0);
      return { status: !(d <= 5) ? "fail" : d > 2.25 || n < 500 ? "warn" : "ok", detail: `${n} dates, read ${d.toFixed(1)} days ago` };
    }),
    check("Live site", async () => {
      const r = await fetch(site, { signal: AbortSignal.timeout(20000) });
      return r.ok ? { status: "ok", detail: `${r.status}` } : { status: "fail", detail: `HTTP ${r.status}` };
    }),
    check("The sealed hub", async () => {
      const r = await fetch(`${site}/sealed`, { signal: AbortSignal.timeout(20000) });
      return r.ok ? { status: "ok", detail: `${r.status}` } : { status: "fail", detail: `HTTP ${r.status}` };
    }),
    // eBay's Marketplace Account Deletion notices for the API4 keyset (WargameCompare's; FigureCompare's until it was paused)
    // come HERE since 2026-12-09 (owner). eBay disables the keyset when the endpoint stops answering, so red, not amber:
    // the challenge needs EBAY_VERIFICATION_TOKEN in Vercel Production (a 400 means it is gone) and a notice needs a 200.
    check("eBay account-deletion endpoint", async () => {
      const url = `${site}/api/ebay/account-deletion`;
      const g = await fetch(`${url}?challenge_code=opsmonitor`, { signal: AbortSignal.timeout(20000) });
      const body = g.ok ? ((await g.json().catch(() => null)) as { challengeResponse?: string } | null) : null;
      if (!g.ok || !/^[0-9a-f]{64}$/.test(body?.challengeResponse ?? ""))
        return { status: "fail", detail: `challenge answered HTTP ${g.status}${g.status === 400 ? ": EBAY_VERIFICATION_TOKEN is missing in Vercel Production" : ""}; eBay will disable the API4 keyset (WargameCompare's eBay prices) if this stays down` };
      const p = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(20000) });
      return p.status === 200
        ? { status: "ok", detail: "challenge answered, a notice gets 200" }
        : { status: "fail", detail: `a deletion notice got HTTP ${p.status}, not 200; eBay will disable the API4 keyset if this stays down` };
    }),
    // Twice a day, timed to the build gate (freshness.yml; owner's UX review 2026-11-23: "an alert when data is over 12 hours old").
    // Best Basket's borrowed store shipping (scripts/borrow-shipping.ts, 2026-11-25): stale or thin means baskets leave stores out.
    check("Best Basket shipping", async () => {
      try {
        const f = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/shipping/borrowed.json"), "utf8")) as { generatedAt: string; stores: Record<string, unknown> };
        const age = (Date.now() - new Date(f.generatedAt).getTime()) / 3_600_000;
        const n = Object.keys(f.stores).length;
        if (age > 24 * 9) return { status: "fail", detail: `borrowed.json is ${(age / 24).toFixed(0)} days old — check the Refresh prices workflow's "Borrow measured shipping" step` };
        return { status: age > 72 || n < SITE.stores.length / 2 ? "warn" : "ok", detail: `${n} of ${SITE.stores.length} stores measured, ${age.toFixed(0)}h old` };
      } catch {
        return { status: "warn", detail: "data/shipping/borrowed.json missing — Best Basket has no store shipping" };
      }
    }),
    // New games on TCGplayer (new-games.yml, weekly; lib/new-games.ts): amber while a game waits for a decision, red when the read stops.
    check("New games on TCGplayer", async () => {
      const { newGamesVerdict } = await import("@/lib/new-games");
      const f = path.join(process.cwd(), "data/state/tcg-categories.json");
      return newGamesVerdict(fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null, new Date());
    }),
    check("Daily price import", async () =>
      ageH < 14 ? { status: "ok", detail: `${ageH.toFixed(1)}h old` } : { status: ageH < 20 ? "warn" : "fail", detail: `data is ${ageH.toFixed(0)}h old — check the Price freshness and Refresh prices workflows` },
    ),
    // Back in stock (scripts/restocks.ts, after every import): amber if the file is missing or stale, never red (display only).
    check("Restock tracker", async () => {
      const { readRestocks } = await import("@/lib/restocks");
      const f = readRestocks();
      if (!f) return { status: "warn", detail: "data/public/restocks.json missing: check the Restocks step of the Refresh prices workflow" };
      const h = (Date.now() - new Date(f.updatedAt).getTime()) / 3_600_000;
      return h < 30 ? { status: "ok", detail: `${f.events.length} restocks kept, ${h.toFixed(1)}h old` } : { status: "warn", detail: `restocks.json is ${h.toFixed(0)}h old: check the Restocks step of the Refresh prices workflow` };
    }),
    // Bing (and Copilot, Yahoo and DuckDuckGo, which read its index) hears of changed pages after each release (scripts/indexnow-submit.ts).
    // Amber, never red: a wait that never sees the release live, or a key IndexNow refuses, only slows those engines down.
    check("Bing ping", async () => {
      let at = "";
      try {
        at = (JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/state/indexnow.json"), "utf8")) as { at: string }).at;
      } catch {}
      const h = (Date.now() - Date.parse(at)) / 3_600_000;
      return h < 72 ? { status: "ok", detail: `last accepted ${h.toFixed(1)}h ago` } : { status: "warn", detail: `no ping accepted ${at ? `since ${at}` : "yet"}: check the IndexNow steps of the Refresh prices workflow` };
    }),
    // Sealed Sniper (scripts/sniper.ts): amber when the webhook is set but no run has written its state for 30 hours, or
    // every candidate of the last run failed the store check (a broken check posts nothing, it never posts wrongly).
    check("Sealed Sniper", async () => {
      let st: { lastRun?: { at: string; candidates: number; fresh: number; posted: number; skipped: Record<string, number> } } | null = null;
      try {
        st = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/state/sniper.json"), "utf8"));
      } catch {
        st = null;
      }
      if (!st?.lastRun) return { status: "warn", detail: "no Sealed Sniper run yet: is DISCORD_SNIPER_WEBHOOK set on the repository?" };
      const h = (Date.now() - Date.parse(st.lastRun.at)) / 3_600_000;
      const r = st.lastRun;
      if (h >= 30) return { status: "warn", detail: `last Sealed Sniper run ${h.toFixed(0)}h ago: check the Sealed Sniper step of Refresh prices` };
      if (r.fresh >= 5 && r.posted === 0) return { status: "warn", detail: `${r.fresh} new candidates, none passed the store check: ${JSON.stringify(r.skipped)}` };
      return { status: "ok", detail: `${r.posted} posted of ${r.fresh} new candidates, ${h.toFixed(1)}h ago` };
    }),
    check("Store imports", async () => {
      const bad = Object.entries(meta.stores).filter(([, s]) => !s.ok || s.matched === 0);
      return bad.length ? { status: bad.length > SITE.stores.length / 3 ? "fail" : "warn", detail: bad.map(([k, s]) => `${k}: ${s.error ?? "0 matched"}`).join("; ") } : { status: "ok", detail: `${SITE.stores.length} stores` };
    }),
    // eBay prices only from this site's own pass (owner, 2026-12-09; lib/ebay-prices.ts): red for an eBay row with no pass of ours,
    // without postage or past 26 hours, or a pass over its daily cap.
    check("eBay prices", async () => ({ ...ebayPriceVerdict(path.join(process.cwd(), "data/public"), meta) })),
    // Our own crawl of the games no sister covers (scripts/crawl-uncovered.ts, before every import; lib/import/crawl.ts).
    check("Own store crawl", async () => {
      let listed: unknown[] = [];
      try {
        listed = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/crawl/stores.json"), "utf8")) as unknown[];
      } catch {}
      if (!Array.isArray(listed) || !listed.length) return { status: "ok", detail: "no stores probed yet (data/crawl/stores.json empty): run the Crawl probe workflow" };
      return crawlVerdict(meta, listed.length, Date.now());
    }),
    // Shops that sent a Google Shopping feed (data/crawl/feeds.json, lib/import/feed.ts): each read within 54 hours.
    check("Feed shops", async () => {
      let feeds: FeedStore[] = [];
      try {
        feeds = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/crawl/feeds.json"), "utf8")) as FeedStore[];
      } catch {}
      return feedVerdict(meta.crawl?.seen, Array.isArray(feeds) ? feeds : [], Date.now());
    }),
    // The Japanese, Korean and Chinese pages' shops (scripts/asia-import.ts): amber when a shop is not read, red when none is for two days.
    check("Asia shop prices", async () => asiaVerdict(asiaFile(), Date.now())),
    // Which games the ads lead with (scripts/ad-demand.ts): amber once the clicks are too old to decide, and the fixed order is back.
    check("Ads follow demand", async () =>
      freshDemand(adDemand as unknown as AdDemand, Date.now()) ? { status: "ok", detail: `ad order from clicks read ${adDemand.asOf.slice(0, 10)}` } : { status: "warn", detail: "data/ad-demand.json is old or thin, so the ads use the fixed game order: check the Ad demand step of Refresh prices" }),
    // Search Console index-diet tracking (scripts/gsc-weekly.ts, Mondays): a missing credential or a stale week is amber, never red.
    check("Search Console weekly", async () => {
      let last: { date: string; impressions28d: number } | null = null;
      try {
        const lines = fs.readFileSync(path.join(process.cwd(), "data/gsc/weekly.jsonl"), "utf8").trim().split("\n").filter(Boolean);
        last = lines.length ? JSON.parse(lines[lines.length - 1]) : null;
      } catch {}
      if (!last) return { status: "warn", detail: "no week recorded yet: needs Bill's Search Console sign-in (GSC_SERVICE_ACCOUNT_JSON secret, GSC_PROPERTY variable)" };
      const age = (Date.now() - new Date(last.date).getTime()) / 86_400_000;
      return age <= 10 ? { status: "ok", detail: `last week recorded ${last.date}, ${last.impressions28d} impressions in 28 days` } : { status: "warn", detail: `last week recorded ${last.date} (${age.toFixed(0)} days ago): check the Search Console weekly workflow` };
    }),
    // The index gate (lib/indexing.ts): how many product pages ask to be indexed. None means the data is stale or the gate broke.
    check("Index gate", async () => {
      const { products, indexSignals, setById } = await import("@/lib/data");
      const { cardInGoogle } = await import("@/lib/indexing");
      const sealed = products().filter((p) => p.kind === "sealed");
      const n = sealed.filter((p) => cardInGoogle(p, indexSignals(p), setById(p.setId))).length;
      return n > 0 ? { status: "ok", detail: `${n} of ${sealed.length} sealed product pages qualify for the index and sitemap` } : { status: "fail", detail: `0 of ${sealed.length} sealed product pages qualify for the index: the data is older than 14 days or the gate is broken` };
    }),
    // The Compare Empire network feed (scripts/family-sync.ts): sisters' "Also in this cluster"
    // blocks read it from GitHub, so a stale one silently empties their tiles for this site.
    check("Family feed", async () => {
      try {
        const f = JSON.parse(fs.readFileSync(path.join(FAMILY_DIR, FEED_FILE), "utf8")) as { generatedAt: string; items: unknown[] };
        const age = (Date.now() - new Date(f.generatedAt).getTime()) / 3_600_000;
        const sisters = familyFeeds().map((x) => x.site);
        if (age > 54) return { status: "fail", detail: `family-feed.json is ${age.toFixed(0)}h old — check the Refresh prices workflow's family step` };
        return { status: age > 30 ? "warn" : "ok", detail: `${f.items.length} items, ${age.toFixed(1)}h old; ${sisters.length} sister feeds (${sisters.join(", ") || "none yet"})` };
      } catch {
        return { status: "fail", detail: "data/public/family/family-feed.json missing — check the Refresh prices workflow's family step" };
      }
    }),
    // Amazon's Creators API (scripts/amazon-asins.ts, daily): informational until Amazon grants access ("off" without
    // secrets, "refused" until the store's account qualifies), then a warning if a market's finder stops running.
    check("Amazon ASIN finder", async () => {
      const dir = path.join(process.cwd(), "data/amazon");
      const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^status-[A-Z]+\.json$/.test(f)) : [];
      if (!files.length) return { status: "ok", detail: "not run yet (no AMAZON_CREATORS_* secrets, or no sealed products)" };
      const parts: string[] = [];
      let stale = 0;
      for (const f of files) {
        const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { at: string; state: string; known?: number; found?: number };
        const age = (Date.now() - new Date(s.at).getTime()) / 3_600_000;
        if (s.state === "ok" && age > 54) stale++;
        parts.push(`${f.slice(7, -5)}: ${s.state}${s.known != null ? `, ${s.known} ASINs` : ""}, ${age.toFixed(0)}h ago`);
      }
      return { status: stale ? "warn" : "ok", detail: parts.join("; ") };
    }),
    // The model-kit import (SITE.kits, scripts/import-kits.ts): its own file,
    // its own stores.
    ...(SITE.kits
      ? [
          check("Model kit import", async () => {
            const f = readKitFile();
            if (!f.generatedAt) return { status: "fail", detail: "data/public/kits.json missing — check the Refresh prices workflow's kit step" };
            const age = (Date.now() - new Date(f.generatedAt).getTime()) / 3_600_000;
            const bad = Object.entries(f.stores).filter(([, s]) => !s.ok || s.matched === 0);
            const total = SITE.kits!.stores.length;
            if (age > 54) return { status: "fail", detail: `kit data is ${age.toFixed(0)}h old` };
            if (f.kits.length < 100) return { status: "fail", detail: `only ${f.kits.length} kits` };
            if (bad.length) return { status: bad.length > total / 3 ? "fail" : "warn", detail: bad.map(([k, s]) => `${k}: ${s.error ?? "0 matched"}`).join("; ") };
            return { status: age > 30 ? "warn" : "ok", detail: `${f.kits.length} kits from ${total} stores, ${age.toFixed(1)}h old` };
          }),
        ]
      : []),
  ]);
  for (const r of results) console.log(`${r.status.toUpperCase().padEnd(4)} ${r.name}: ${r.detail}`);
  // Empire HQ's copy (status and our own sentences only: the branch is public, like this log).
  const overall = results.some((r) => r.status === "fail") ? "fail" : results.some((r) => r.status === "warn") ? "warn" : "ok";
  const status = { v: 1, site: SITE_HOST, at: new Date().toISOString(), overall, checks: results };
  fs.writeFileSync(process.env.OPS_STATUS_FILE || "ops-status.json", JSON.stringify(status, null, 1) + "\n");
  const bad = results.filter((r) => r.status === "fail");
  if (bad.length) {
    // A failed run makes GitHub email the repo owner (no email service needed). Warnings
    // wait for Empire HQ and the Monday report.
    console.error(`
${bad.length} check(s) failed: ${bad.map((r) => r.name).join(", ")}`);
    process.exit(1);
  }
}
main();
