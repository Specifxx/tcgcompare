// The daily import (GitHub Actions, .github/workflows/refresh-prices.yml):
//
//   TCGCSV catalogue + TCGplayer prices → every Shopify store we track →
//   eBay (budgeted, see src/lib/import/ebay.ts) → price history → data/public
//
// It writes ONLY public data, and only to data/. The workflow commits data/ to
// main and then dispatches production-deploy, so the site's data and its
// deployment change once a day, together.
//
// Env: EBAY_CLIENT_ID / EBAY_CLIENT_SECRET (optional; no eBay without them),
// EBAY_REFRESH=false to skip eBay, IMPORT_SKIP_STORES=1 to skip stores (local testing).
import fs from "node:fs";
import path from "node:path";
import { SITE } from "@/site.config";
import type { Catalog, EbayPick, Market, Meta, Offer, PriceEntry, Prices, StoreConfig, StoreStatus } from "@/lib/site-types";
import { CURRENCY } from "@/lib/site-types";
import { loadTcgcsv, referenceCents } from "@/lib/import/tcgcsv";
import { fetchStore, storeCurrency } from "@/lib/import/shopify";
import { readDemandSlugs } from "@/lib/import/demand";
import { dailyCapFromEnv, pacificDay, runBudget, wargameDue } from "@/lib/import/ebay-budget";
import { demandScores, readWargameDays, type DemandFile } from "@/lib/import/ebay-demand";
import { focusCatalog, marketCents } from "@/lib/import/focus";
import { closedShopHosts, DAILY_CLOSED_SHOPS_URL, dailyClosedHosts, loadSisterOffers, MAX_AGE_H as SISTER_MAX_AGE_H, mergedSisterGroups, sellOutClosedShops } from "@/lib/import/sisters";
import { carryDownSisters, groupsToKeep, heldForDownSisters, updateCulled, type CulledMap, type SisterMemo } from "@/lib/import/continuity";
import { OFFER_FLOOR, vetStores, type Refusal } from "@/lib/import/vet";
import { NATIVE_LANGUAGE_LINES } from "@/lib/import/wrong-product";
import { singleCardJudge } from "@/lib/import/single-card";
import { addCrawlOffers, carryCrawl, crawlIndex, crawlStoreKeys, storeIdentity, takeCrawl, type CrawlRun, type CrawlStore, type PickContext } from "@/lib/import/crawl";
import type { CrawlMeta } from "@/lib/site-types";
import { sisterHostsByLine } from "./crawl-probe";
import type { FeedStore } from "@/lib/import/feed";
import { buildIndex, type MatchIndex, handleOf, isForeign, isPreorder, isUnfitListing, looksSealed, matchCard, matchSealed, printingOf } from "@/lib/import/match";
import {
  ebayCredentials,
  ebayRemaining,
  ebayToken,
  listingMatches,
  planEbayRefresh,
  searchLowest,
  useListingNames,
  useSetEditions,
  type EbayState,
} from "@/lib/import/ebay";
import { hostOf } from "@/lib/borrowed-shipping";
import { overPeers, underPeers, ebayBandOf, ebayReferenceUsd, ebayTrusted, heldCentsFor, heldLaunchReference, LAUNCH_MIN_STORES, launchReferenceCents, nextLaunchRefs, storePriceTrusted, tcgplayerOfferCents, type LaunchRef } from "@/lib/import/sanity";
import { appendPoint, dayNumber, pctChange, readSetHistory, writeSetHistory } from "@/lib/import/history";
import { readSetLows, recordLows, storeLowsByMarket, writeSetLows } from "@/lib/import/store-lows";
import { fetchJson } from "@/lib/import/http";
import { readAllPrices, writePrices } from "@/lib/price-store";

const PUBLIC = path.join(process.cwd(), "data", "public");
const STATE = path.join(process.cwd(), "data", "state");
const STORE_CARRY_H = 72; // a failed store's previous offers are kept this long
const EBAY_MAX_AGE_H = 26; // an eBay result older than this is left out (DexCompare's listing bound)

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}
function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data) + "\n");
}

async function fxRates(prev: Record<string, number>): Promise<Record<string, number>> {
  try {
    const d = await fetchJson<{ rates: Record<string, number> }>(
      "https://api.frankfurter.dev/v1/latest?base=USD&symbols=GBP,CAD,AUD,EUR,SGD",
    );
    return { USD: 1, ...d.rates };
  } catch (e) {
    console.warn(`[fx] ${(e as Error).message} — keeping yesterday's rates`);
    return Object.keys(prev).length ? prev : { USD: 1, GBP: 0.75, CAD: 1.4, AUD: 1.42, EUR: 0.89, SGD: 1.28 };
  }
}

/** A product keeps yesterday's slug (its URL never changes), unless another product now holds that slug. */
function keepSlugs(products: Catalog["products"], prev: Catalog | null) {
  if (!prev) return;
  const was = new Map(prev.products.map((p) => [p.id, p.slug]));
  const taken = new Set(products.map((p) => p.slug));
  for (const p of products) {
    const old = was.get(p.id);
    if (!old || old === p.slug || taken.has(old)) continue;
    console.log(`[slug] ${p.id} keeps ${old} (today's listing reads ${p.slug})`);
    taken.delete(p.slug);
    p.slug = old;
    taken.add(old);
  }
}

async function main() {
  const now = new Date();
  const today = dayNumber(now);
  const prevPrices: Prices = { generatedAt: "", byId: readAllPrices() };
  const prevMeta = readJson<Meta | null>(path.join(PUBLIC, "meta.json"), null);

  // 1. Catalogue + TCGplayer
  console.log(`[tcgcsv] category ${SITE.tcgcsvCategoryId}`);
  const prevCatalog = readJson<Catalog | null>(path.join(PUBLIC, "catalog.json"), null);
  // A group the last catalogue still has a page in is read whatever its age (lib/import/continuity.ts).
  // So is a group where a merged sister (its site now 301s here) lists a product in stock (lib/import/sisters.ts).
  const keepGroups = groupsToKeep(prevCatalog, SITE.catalogFocus?.evergreenGroups);
  for (const g of mergedSisterGroups(process.env.SISTER_DIR, [...(SITE.family.merged ?? []), ...(SITE.family.wideSisters ?? [])])) keepGroups.add(g);
  const loaded = await loadTcgcsv(now, keepGroups);
  // A game or a set TCGCSV could not serve today would drop its products (and 301 their pages) for a day: keep
  // yesterday's data instead and let the next run try again.
  if (loaded.failedLines.length || loaded.failedSets) throw new Error(`TCGCSV: ${loaded.failedLines.length} games and ${loaded.failedSets} sets could not be read; keeping yesterday's data`);
  const { tcg } = loaded;
  let { sets, products } = loaded;
  console.log(`[tcgcsv] ${sets.length} sets, ${products.length} products`);
  keepSlugs(products, prevCatalog);
  const demand = SITE.catalogFocus ? readDemandSlugs() : new Set<string>();
  const prevKept = prevMeta?.sealedFocused ? new Set(prevCatalog?.products.map((p) => p.id) ?? []) : new Set<number>();
  // Before release TCGplayer carries placeholder listings ($9,999 boxes) with
  // no market price. For upcoming sets, only a real market price counts.
  const upcomingIds = new Set(sets.filter((s) => s.upcoming).map((s) => s.id));
  for (const p of products)
    if (upcomingIds.has(p.setId) && tcg[p.id])
      for (const [k, v] of Object.entries(tcg[p.id])) if (v.market == null) delete tcg[p.id][k];
  const byId = new Map(products.map((p) => [p.id, p]));
  const fx = await fxRates(prevMeta?.fx ?? {});

  // 2. Stores
  const idx = buildIndex(products, sets, SITE.numberStyle, { rarityMustAgree: SITE.rarityMustAgree, rarityAliases: SITE.rarityAliases, setEditions: SITE.setEditions });
  useSetEditions(sets);
  const storeOffers = new Map<number, Offer[]>();
  const storeStatus: Record<string, StoreStatus> = {};
  const addOffer = (id: number, o: Offer) => {
    if (!storeOffers.has(id)) storeOffers.set(id, []);
    storeOffers.get(id)!.push(o);
  };
  let sisterStatus: Meta["sisters"];
  let sisterStores: (typeof SITE.stores) | null = null;
  let refused: Refusal[] = [];
  let downStores = new Set<string>();
  let crawlMeta: CrawlMeta | undefined;
  const crawlOffers = new WeakSet<Offer>();
  // Launch references 3+ stores set in the last week (lib/import/sanity.ts heldLaunchReference): from yesterday's meta;
  // once only, when the meta has never held any, seeded from yesterday's own kept rows (3+ distinct stores in stock).
  const isUpcoming = (id: number) => byId.has(id) && upcomingIds.has(byId.get(id)!.setId);
  const prevLaunch = new Map<number, LaunchRef>();
  for (const [k, r] of Object.entries(prevMeta?.launchRefs ?? {})) if (isUpcoming(Number(k)) && r) prevLaunch.set(Number(k), r);
  if (!prevMeta?.launchRefs)
    for (const [k, entry] of Object.entries(prevPrices.byId)) {
      const id = Number(k);
      if (!isUpcoming(id)) continue;
      const cheapest = new Map<string, number>();
      for (const o of entry.offers) {
        if (!o.inStock || o.stale || /^(ebay|tcgplayer|amazon)/.test(o.source)) continue;
        const usd = o.cents / (fx[o.currency] ?? 1);
        if (!(cheapest.get(o.source)! <= usd)) cheapest.set(o.source, usd);
      }
      const market = referenceCents(tcg[id]);
      if (market == null || cheapest.size < LAUNCH_MIN_STORES) continue;
      const ref = launchReferenceCents(market, [...cheapest.values()]);
      if (ref != null && ref < market) prevLaunch.set(id, { cents: Math.round(ref), at: prevMeta?.updatedAt ?? now.toISOString(), stores: [...cheapest.keys()].sort() });
    }
  // Products 3+ stores priced today: the reference they set (null when it is not under the market).
  const judgedLaunch = new Map<number, { cents: number; stores: string[] } | null>();
  let launchJudged = false;
  if (process.env.SISTER_DIR) {
    // Store rows come from our sister sites' published data, by TCGplayer product id (lib/import/sisters.ts).
    const lineOfSet = new Map(sets.map((st) => [st.id, st.line] as const));
    // One card out of a deck or a pack is not the deck or the pack (lib/import/single-card.ts).
    const setNameById = new Map(sets.map((st) => [st.id, st.name] as const));
    const singleCard = singleCardJudge({ names: loaded.names, lines: SITE.lines ?? [], lineOf: (p) => lineOfSet.get(p.setId), setNameOf: (p) => setNameById.get(p.setId) ?? "" });
    const res = loadSisterOffers(
      process.env.SISTER_DIR,
      now,
      undefined,
      (id) => byId.get(id)?.name,
      (id) => NATIVE_LANGUAGE_LINES.has(lineOfSet.get(byId.get(id)?.setId ?? -1) ?? ""),
      (id, url) => (byId.has(id) ? singleCard("", url, byId.get(id)!) : null),
    );
    // A sister that is down: its stores' rows from the previous import, for at most 72 hours after its data was last
    // fresh (lib/import/continuity.ts). They go through the same vetting and price band as live rows.
    const carry = carryDownSisters({
      status: res.status,
      prevStatus: prevMeta?.sisters,
      prevById: prevPrices.byId,
      live: res.offers,
      liveStores: res.stores,
      prevStores: readJson<StoreConfig[]>(path.join(PUBLIC, "stores.json"), []),
      now,
      maxAgeH: SISTER_MAX_AGE_H,
    });
    for (const [id, list] of carry.offers) res.offers.set(id, [...(res.offers.get(id) ?? []), ...list]);
    res.stores.push(...carry.stores);
    res.stores.sort((a, b) => a.key.localeCompare(b.key));
    downStores = carry.downStores;
    for (const [id, st] of Object.entries(carry.status)) if (!st.ok) console.warn(`[sister] ${id} down: ${st.carried ?? 0} rows carried from the previous import (data of ${st.at ?? "unknown"})`);
    sisterStatus = carry.status;
    // Our own crawl of the games no sister covers (lib/import/crawl.ts): scripts/crawl-uncovered.ts ran just before
    // and left its listings in data/crawl/listings.json. Each is taken only by the TCGplayer id it carries, then goes
    // through the same vetting and price band as a sister's row below.
    crawlMeta = mergeOwnCrawl({
      res, products, sets, prevMeta, prevById: prevPrices.byId, now, crawlOffers, singleCard,
      // A crawled listing taken by title must sit at 40-250% (owner, 2026-11-16: widened from 60-160%) of TCGplayer's market price (lib/import/crawl.ts pickByTitle).
      inBand: (id, cents, market) => {
        const ref = byId.has(id) ? referenceCents(tcg[id]) : null;
        if (ref == null || ref <= 0) return false;
        const usd = cents / (fx[CURRENCY[market]] ?? 1);
        return usd >= ref * 0.4 && usd <= ref * 2.5;
      },
      inBandWide: (id, cents, market) => {
        const ref = byId.has(id) ? referenceCents(tcg[id]) : null;
        if (ref == null || ref <= 0) return false;
        const usd = cents / (fx[CURRENCY[market]] ?? 1);
        return usd >= ref * 0.4 && usd <= ref * 2.5;
      },
      // An upcoming set's title or AI pick refused only by that band is judged again against the stores' own median
      // (lib/import/crawl.ts takeCrawl), as the sister rows are below (launchReferenceCents).
      launch: {
        upcoming: isUpcoming,
        marketCents: (id) => (byId.has(id) ? referenceCents(tcg[id]) : null),
        usd: (cents, market) => cents / (fx[CURRENCY[market]] ?? 1),
        held: (id, stores) => heldCentsFor(prevLaunch.get(id), stores, now),
      },
    });
    // A shop whose own pages say it takes no orders, or posts none, is sold out here for every game (lib/import/sisters.ts).
    const daily = await fetch(DAILY_CLOSED_SHOPS_URL, { signal: AbortSignal.timeout(15_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const closedShops = sellOutClosedShops(res, new Set([...closedShopHosts(process.env.SISTER_DIR, now), ...dailyClosedHosts(daily, now)]));
    if (closedShops.length) console.log(`[sister] written as sold out (no online orders, or nothing posted): ${closedShops.join(", ")}`);
    sisterStores = res.stores;
    // Store vetting (lib/import/vet.ts): a blocked, domain-less or too-cheap-to-be-true store shows no row at all.
    const blocklist = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "store-blocklist.json"), "utf8")) as Record<string, string>;
    // Shared scam denylist (TCGEmpire scam-sweep: banned + auto-hidden, owner 2026-11-16). Best-effort: a failed fetch keeps the local list.
    try {
      const r = await fetch("https://raw.githubusercontent.com/Specifxx/TCGEmpire/main/data/store-vetting/denylist.json", { signal: AbortSignal.timeout(15_000) });
      if (r.ok) for (const d of ((await r.json()) as { domains?: { domain: string; why?: string }[] }).domains ?? []) blocklist[d.domain.replace(/^www\./, "")] ??= `shared denylist: ${d.why ?? "scam"}`;
    } catch {}
    refused = vetStores({ stores: res.stores, offers: res.offers, refCents: (id) => (byId.has(id) ? referenceCents(tcg[id]) : null), fx, blocklist });
    const out = new Set(refused.map((r) => r.key));
    for (const r of refused) console.log(`[vet] ${r.key} (${r.host}) refused: ${r.why}`);
    let dropped = 0;
    let launchKept = 0;
    for (const [id, list] of res.offers) {
      if (!byId.has(id)) continue;
      const market = referenceCents(tcg[id]);
      // An upcoming set's product is judged against the stores' own median when it is lower (lib/import/sanity.ts
      // launchReferenceCents): TCGplayer's pre-order "market" is a few early sales, not a price.
      let ref = market;
      if (upcomingIds.has(byId.get(id)!.setId)) {
        const cheapest = new Map<string, number>();
        for (const o of list) {
          if (out.has(o.source) || !o.inStock) continue;
          const usd = o.cents / (fx[o.currency] ?? 1);
          if (!(cheapest.get(o.source)! <= usd)) cheapest.set(o.source, usd);
        }
        ref = heldLaunchReference(market, [...cheapest.values()], heldCentsFor(prevLaunch.get(id), cheapest.keys(), now));
        // 3+ stores priced it today: their reference is held for the next week, or none is when the market stood (nextLaunchRefs).
        if (market != null && cheapest.size >= LAUNCH_MIN_STORES) judgedLaunch.set(id, ref != null && ref < market ? { cents: ref, stores: [...cheapest.keys()] } : null);
      }
      for (const o of list) {
        if (out.has(o.source)) continue;
        // The same sanity band as a store pass: under half or over four times TCGplayer's market price is
        // likelier another product than a deal.
        const usd = o.cents / (fx[o.currency] ?? 1);
        if (!storePriceTrusted(usd, ref, OFFER_FLOOR)) { dropped++; continue; }
        if (ref !== market && !storePriceTrusted(usd, market, OFFER_FLOOR)) launchKept++;
        addOffer(id, o);
        if (crawlMeta && crawlOffers.has(o)) crawlMeta.offers++;
        const st = (storeStatus[o.source] ??= { ok: true, products: 0, matched: 0, at: now.toISOString() });
        st.products++;
        st.matched++;
      }
    }
    launchJudged = true;
    console.log(`[sister] ${[...storeOffers.values()].reduce((a, l) => a + l.length, 0)} offers kept on ${storeOffers.size} products, ${dropped} outside the price band, ${launchKept} kept by the launch reference`);
  } else if (process.env.IMPORT_SKIP_STORES !== "1") {
    // Stores in parallel (each one still paginates politely, one page at a
    // time): ~200 stores one after another would not fit the Actions timeout.
    const queue = SITE.stores.slice();
    const runStore = async (store: (typeof SITE.stores)[number]) => {
      try {
        const cur = await storeCurrency(store);
        if (cur && cur !== CURRENCY[store.market])
          throw new Error(`store charges ${cur}, but is configured for ${store.market} (${CURRENCY[store.market]}) — fix its market in src/content/stores.ts`);
        const items = await fetchStore(store);
        let matched = 0;
        // Several listings can match one product (NM / foil / pre-order rows):
        // keep the cheapest in-stock one per printing.
        const best = new Map<string, Offer>();
        for (const it of items) {
          if (isUnfitListing(it.title)) continue;
          if (isForeign(handleOf(it.url))) continue;
          const sealed = looksSealed(it.title, it.productType, SITE.numberStyle);
          const m = sealed ? matchSealed(it.title, idx) : matchCard(it.title, idx, `${it.productType} | ${it.tags.join(" | ")}`);
          if (!m) continue;
          matched++;
          // Price sanity: a store price under half or over four times the
          // TCGplayer reference is far likelier a bad match (or a damaged /
          // graded copy) than a real deal. Leave it out.
          const ref = referenceCents(tcg[m.product.id]);
          const usd = it.cents / (fx[CURRENCY[store.market]] ?? 1);
          if (!storePriceTrusted(usd, ref, OFFER_FLOOR)) continue;
          const offer: Offer = {
            source: store.key,
            market: store.market,
            currency: CURRENCY[store.market],
            cents: it.cents,
            inStock: it.inStock,
            url: it.url,
            title: it.title,
            printing: m.product.kind === "card" ? printingOf(it.title, it.variantTitle, m.product.printings) : undefined,
            preorder: isPreorder(it.title, it.tags) || undefined,
          };
          const k = `${m.product.id}|${offer.printing ?? ""}`;
          const cur = best.get(k);
          if (!cur || (offer.inStock && !cur.inStock) || (offer.inStock === cur.inStock && offer.cents < cur.cents))
            best.set(k, offer);
        }
        for (const [k, o] of best) addOffer(Number(k.split("|")[0]), o);
        storeStatus[store.key] = { ok: true, products: items.length, matched, at: now.toISOString() };
        console.log(`[store] ${store.key}: ${items.length} listings, ${matched} matched, ${best.size} offers`);
      } catch (e) {
        const msg = (e as Error).message.slice(0, 300);
        console.warn(`[store] ${store.key} FAILED: ${msg}`);
        const prev = prevMeta?.stores[store.key];
        storeStatus[store.key] = { ok: false, products: 0, matched: 0, at: prev?.at ?? now.toISOString(), error: msg };
        // Carry yesterday's offers for a short outage rather than blanking the store.
        if (prev?.ok !== false && prev && now.getTime() - new Date(prev.at).getTime() < STORE_CARRY_H * 3_600_000) {
          for (const [id, entry] of Object.entries(prevPrices.byId))
            for (const o of entry.offers) if (o.source === store.key) addOffer(Number(id), o);
        }
      }
    };
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        while (queue.length) await runStore(queue.shift()!);
      }),
    );
  } else {
    for (const [id, entry] of Object.entries(prevPrices.byId))
      for (const o of entry.offers) if (o.source !== "ebay" && o.source !== "tcgplayer") addOffer(Number(id), o);
  }

  // 2a. A store far under every other store selling the product in its market is another product (lib/import/sanity.ts underPeers).
  {
    let n = 0;
    let dear = 0;
    // One shop selling in two countries has two keys: its host names it.
    const shopOf = new Map((sisterStores ?? SITE.stores).map((s) => [s.key, hostOf(s.base) ?? s.key]));
    for (const [id, list] of storeOffers) {
      const market = byId.has(id) ? referenceCents(tcg[id]) : null;
      const usd = (o: Offer) => o.cents / (fx[o.currency] ?? 1);
      const under = underPeers(list, byId.get(id)?.name, { marketUsdCents: market, usd });
      // And one far over them all, where TCGplayer has no market to hold it to (overPeers).
      const left = under.size ? list.filter((o) => !under.has(o)) : list;
      const over = byId.has(id) ? overPeers(left, market, usd, (k) => shopOf.get(k) ?? k) : new Set<Offer>();
      if (!under.size && !over.size) continue;
      n += under.size;
      dear += over.size;
      storeOffers.set(id, left.filter((o) => !over.has(o)));
    }
    console.log(`[peers] ${n} store offers dropped, far under every other store in their market; ${dear} far over every other store, with no TCGplayer market`);
  }

  // 2b. The sealed focus (SITE.catalogFocus, lib/import/focus.ts): only sealed product with real demand keeps a page.
  if (SITE.catalogFocus) {
    const kept = focusCatalog({ products, sets, offers: storeOffers, tcg, rule: SITE.catalogFocus, now, demand, previous: prevKept });
    const keptIds = new Set(kept.map((p) => p.id));
    // Never culled only because a sister was down this run (lib/import/continuity.ts).
    const held = heldForDownSisters({ products, keptIds, previous: prevKept, prevById: prevPrices.byId, downStores });
    if (held.length) {
      for (const p of held) keptIds.add(p.id);
      kept.splice(0, kept.length, ...products.filter((p) => keptIds.has(p.id)));
      console.warn(`[focus] ${held.length} products held: a sister their store rows came from is down`);
      for (const st of Object.values(sisterStatus ?? {}))
        if (!st.ok) {
          const mine = new Set(st.stores ?? []);
          (st as SisterMemo).held = held.filter((p) => (prevPrices.byId[p.id]?.offers ?? []).some((o) => mine.has(o.source))).length;
        }
    }
    // Sizing only (FOCUS_SIZING=1, trial import): what loosening the focus would add, per game. Changes nothing.
    if (process.env.FOCUS_SIZING === "1") {
      const lineOfSet = new Map(sets.map((x) => [x.id, x.line ?? "-"]));
      const min = SITE.catalogFocus.minCents;
      const rows: Record<string, { culled: number; overFloorOld: number; underFloor: number; noPrice: number; withStoreOffer: number; storeOffers: number }> = {};
      for (const p of products) {
        if (keptIds.has(p.id) || p.kind !== "sealed" || p.sealedType === "Insert" || p.rarity) continue;
        const line = lineOfSet.get(p.setId) ?? "-";
        const r = (rows[line] ??= { culled: 0, overFloorOld: 0, underFloor: 0, noPrice: 0, withStoreOffer: 0, storeOffers: 0 });
        const m = marketCents(tcg[p.id]);
        r.culled++;
        if (m == null) r.noPrice++; else if (m < min) r.underFloor++; else r.overFloorOld++;
        const o = storeOffers.get(p.id)?.length ?? 0;
        if (o) { r.withStoreOffer++; r.storeOffers += o; }
      }
      console.log(`[sizing] kept ${kept.length}; culled sealed non-insert by game: ${JSON.stringify(rows)}`);
      writeJson(path.join(process.cwd(), "data", "crawl", "focus-sizing.json"), { at: now.toISOString(), kept: kept.length, byGame: rows });
    }
    for (const p of products) if (!keptIds.has(p.id)) byId.delete(p.id);
    for (const id of [...storeOffers.keys()]) if (!keptIds.has(id)) storeOffers.delete(id);
    console.log(`[focus] ${kept.length} of ${products.length} sealed products kept (${prevKept.size ? "with" : "without"} yesterday's list)`);
    products = kept;
    for (const s of sets) s.productCount = products.filter((p) => p.setId === s.id).length;
    // A set with nothing kept has no page: it leaves the catalogue (thousands of card-only sets otherwise).
    sets = sets.filter((s) => s.productCount > 0);
    const perLine = new Map<string, number>();
    for (const s of sets) perLine.set(s.line ?? "-", (perLine.get(s.line ?? "-") ?? 0) + s.productCount);
    console.log(`[focus] by game: ${[...perLine].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}`);
    const perType = new Map<string, number>();
    for (const p of products) perType.set(p.sealedType ?? "?", (perType.get(p.sealedType ?? "?") ?? 0) + 1);
    console.log(`[focus] by type: ${[...perType].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}`);
  }
  const catalog: Catalog = { generatedAt: now.toISOString(), sets, products };

  // 3. eBay
  // The names an eBay title is read against (lib/import/ebay-title.ts): the products and sets that have a page today.
  useListingNames(products, sets);
  const refUsd = new Map(products.map((p) => [p.id, referenceCents(tcg[p.id])]));
  // What the product's own shops allow an eBay price to be (lib/import/sanity.ts ebayBand).
  const ebayBandFor = (id: number, market: Market) => ebayBandOf(storeOffers.get(id), market, refUsd.get(id), fx[CURRENCY[market]] ?? 1);
  const ebayState = readJson<EbayState>(path.join(STATE, "ebay.json"), {});
  const usage = readJson<{ day: string; calls: number }>(path.join(STATE, "ebay-usage.json"), { day: "", calls: 0 });
  // eBay's quota day is Pacific (lib/import/ebay-budget.ts); the owner's script sets TCGPRICES_EBAY_DAILY_CAP with the keys.
  const dayKey = pacificDay(now);
  if (usage.day !== dayKey) Object.assign(usage, { day: dayKey, calls: 0 });
  const dailyCap = dailyCapFromEnv(process.env.TCGPRICES_EBAY_DAILY_CAP);
  let ebayMeta: Meta["ebay"] = prevMeta?.ebay ?? null;
  if (dailyCap > 0 && ebayCredentials() && process.env.EBAY_REFRESH !== "false") {
    try {
      const token = await ebayToken();
      const remaining = await ebayRemaining(token);
      const wgDays = await readWargameDays();
      const due = wargameDue(now, wgDays);
      const budget = runBudget({ dailyCap, usedToday: usage.calls, remaining, wargameDue: due });
      const recentSets = new Set(
        sets
          .filter((s) => s.upcoming || (s.releasedOn && now.getTime() - new Date(s.releasedOn).getTime() < 45 * 86_400_000))
          .map((s) => s.id),
      );
      const plan = planEbayRefresh({
        products,
        refUsdCents: refUsd,
        // Buy clicks and product-page views from data/demand.json (most earning first; owner, 2026-12-09).
        clicks30d: demandScores(readJson<DemandFile>(path.join(process.cwd(), "data", "demand.json"), {}), products),
        newSetIds: recentSets,
        state: ebayState,
        budget,
        now,
      });
      if (due) console.log("[ebay] WargameCompare's weekly run is still due: holding its share of the keyset");
      console.log(
        `[ebay] app remaining ${remaining ?? "unknown"}, own ${usage.calls}/${dailyCap} used today (Pacific ${dayKey}) → budget ${budget}; ${plan.eligible} products ≥ $${SITE.ebay.minPriceUsd}; ${plan.calls.length} planned`,
      );
      let refreshed = 0;
      let stop = false;
      const queue = plan.calls.slice();
      const worker = async () => {
        while (!stop && queue.length) {
          const c = queue.shift()!;
          const ref = refUsd.get(c.product.id) ?? null;
          try {
            usage.calls++;
            const offer = await searchLowest(token, c.product, c.market, ref, fx[CURRENCY[c.market]] ?? 1, ebayBandFor(c.product.id, c.market));
            (ebayState[c.product.id] ??= {})[c.market] = { at: now.toISOString(), offer };
            refreshed++;
          } catch (e) {
            if ((e as { quota?: boolean }).quota) stop = true;
            console.warn(`[ebay] ${c.product.id} ${c.market}: ${(e as Error).message}`);
          }
        }
      };
      await Promise.all(Array.from({ length: 4 }, worker));
      ebayMeta = { day: dayKey, calls: usage.calls, budget: dailyCap, eligible: plan.eligible, refreshed, at: now.toISOString() };
      console.log(`[ebay] refreshed ${refreshed}`);
    } catch (e) {
      console.warn(`[ebay] skipped: ${(e as Error).message}`);
    }
  }
  // Re-check saved eBay results against today's rules (and price floor), so a
  // tightened rule purges old matches without spending calls.
  for (const [id, markets] of Object.entries(ebayState)) {
    const p = byId.get(Number(id));
    const ref = refUsd.get(Number(id));
    for (const [mk, e] of Object.entries(markets ?? {}) as [Market, { at: string; offer: Offer | null }][]) {
      if (!p || !e?.offer) continue;
      const usd = e.offer.cents / (fx[e.offer.currency] ?? 1);
      // A listing read as one printing ("1st Edition") is held to that
      // printing's price: under half of it is a mislabelled or other copy.
      const own = e.offer.printing ? tcg[p.id]?.[e.offer.printing] : undefined;
      const floor = (own && (own.market ?? own.mid ?? own.low)) ?? ref;
      if (!listingMatches(p, e.offer.title) || (floor != null && usd < floor * 0.5)) markets![mk] = { at: e.at, offer: null };
    }
  }
  // Drop state for products that left the catalogue.
  for (const id of Object.keys(ebayState)) if (!byId.has(Number(id))) delete ebayState[id];

  // 4. Prices + history
  const prices: Prices = { generatedAt: now.toISOString(), byId: {} };
  const histories = new Map<number, ReturnType<typeof readSetHistory>>();
  const lowsBySet = new Map<number, ReturnType<typeof readSetLows>>(); // store-price history for the deal agent (import/store-lows.ts)
  let offerCount = 0;
  for (const p of products) {
    const t = tcg[p.id] ?? {};
    const offers: Offer[] = [...(storeOffers.get(p.id) ?? [])];
    const ref = refUsd.get(p.id);
    // eBay prices from this site's OWN pass only (owner, 2026-12-09: Figure's spare calls on the second account's keyset; before
    // that, 2026-11-14, eBay was a tagged search only). A sister's eBay listing is still never used. A result older than
    // EBAY_MAX_AGE_H is left out (the eBay row falls back to its tagged search), and one outside the sanity band vs the reference
    // or the store prices is dropped (lib/import/sanity.ts ebayTrusted, ebayBand).
    for (const [market, e] of Object.entries(ebayState[p.id] ?? {}) as [Market, { at: string; offer: Offer | null }][]) {
      if (!e?.offer || now.getTime() - new Date(e.at).getTime() > EBAY_MAX_AGE_H * 3_600_000) continue;
      const ebayRef = ebayReferenceUsd(ref, offers.filter((o) => o.inStock).map((o) => o.cents / (fx[o.currency] ?? 1)));
      if (!ebayTrusted(e.offer.cents / (fx[e.offer.currency] ?? 1), ebayRef)) continue;
      const band = ebayBandFor(p.id, market);
      const delivered = e.offer.cents + (e.offer.shippingCents ?? 0);
      if (delivered < band.min || delivered > band.max) continue;
      offers.push({ ...e.offer, market, checkedAt: e.at });
    }
    const tcgLow = Object.values(t).map((x) => x.low).filter((x): x is number => x != null);
    const tcgCents = tcgplayerOfferCents(tcgLow, ref);
    if (tcgCents != null) {
      offers.push({
        source: "tcgplayer",
        market: "US",
        currency: "USD",
        cents: tcgCents,
        inStock: tcgLow.length > 0,
        url: p.tcgUrl,
        title: `${p.name} on TCGplayer`,
      });
    } else {
      // Owner, 2026-12-02: TCGplayer left the feed for this product — keep the last price we have, with its
      // last-checked time, instead of no row. Never the best price. (No eBay carry here: this site never has eBay prices.)
      const prevTcg = prevPrices.byId[p.id]?.offers.find((o) => o.source === "tcgplayer");
      if (prevTcg) offers.push({ ...prevTcg, inStock: false, stale: true, checkedAt: prevTcg.checkedAt || prevPrices.generatedAt || undefined });
    }
    offers.sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.cents - b.cents);
    offerCount += offers.length;

    if (!histories.has(p.setId)) histories.set(p.setId, readSetHistory(p.setId));
    const h = histories.get(p.setId)!;
    if (!lowsBySet.has(p.setId)) lowsBySet.set(p.setId, readSetLows(p.setId));
    const sl = lowsBySet.get(p.setId)!;
    const todayLows = storeLowsByMarket(offers);
    if (Object.keys(todayLows).length || sl[p.id]) sl[p.id] = recordLows(sl[p.id], today, todayLows);
    if (ref != null) h[p.id] = appendPoint(h[p.id] ?? [], today, ref);
    const entry: PriceEntry = {
      tcg: t,
      offers,
      change7d: pctChange(h[p.id], today, 7),
      change30d: pctChange(h[p.id], today, 30),
    };
    prices.byId[p.id] = entry;
  }
  for (const [setId, h] of histories) writeSetHistory(setId, h);
  for (const [setId, l] of lowsBySet) writeSetLows(setId, l);

  // 5. eBay Picks (the homepage banner): the most valuable cards (sealed products on a sealed-only site) with a fresh
  // US listing, newest sets first. No extra calls: reuses step 3's results.
  const setRank = new Map(sets.map((s, i) => [s.id, i]));
  const picks: EbayPick[] = products
    .filter((p) => (SITE.sealedOnly ? p.kind === "sealed" && p.sealedType !== "Insert" : p.kind === "card"))
    .map((p) => ({ p, e: prices.byId[p.id].offers.find((o) => o.source === "ebay" && o.market === "US") }))
    .filter((x) => x.e)
    .sort(
      (a, b) =>
        (setRank.get(a.p.setId)! < 3 ? 0 : 1) - (setRank.get(b.p.setId)! < 3 ? 0 : 1) ||
        (refUsd.get(b.p.id) ?? 0) - (refUsd.get(a.p.id) ?? 0),
    )
    .slice(0, 12)
    .map(({ p, e }) => ({
      productId: p.id,
      name: p.name,
      image: p.image,
      cents: e!.cents,
      currency: e!.currency,
      url: e!.url,
      title: e!.title,
      marketCents: refUsd.get(p.id) ?? null,
    }));

  const meta: Meta = {
    updatedAt: now.toISOString(),
    fx,
    stores: storeStatus,
    ebay: ebayMeta,
    ...(SITE.catalogFocus ? { sealedFocused: true } : {}),
    ...(sisterStatus ? { sisters: sisterStatus } : {}),
    ...(crawlMeta ? { crawl: crawlMeta } : {}),
    // Only a run whose sister band judged the stores rewrites the held references; any other run passes them on as read.
    ...(launchJudged
      ? { launchRefs: Object.fromEntries([...nextLaunchRefs(prevLaunch, judgedLaunch, now, isUpcoming)].map(([id, r]) => [String(id), r])) }
      : prevMeta?.launchRefs ? { launchRefs: prevMeta.launchRefs } : {}),
    counts: {
      cards: products.filter((p) => p.kind === "card").length,
      sealed: products.filter((p) => p.kind === "sealed").length,
      offers: offerCount,
      sets: sets.length,
    },
  };

  writeJson(path.join(PUBLIC, "catalog.json"), catalog);
  // The store directory (src/content/stores.ts reads it): every sister store with an offer on a kept product.
  if (sisterStores) {
    writeJson(path.join(PUBLIC, "store-vetting.json"), { at: now.toISOString(), refused });
    const live = new Set([...storeOffers.values()].flatMap((l) => l.map((o) => o.source)));
    writeJson(path.join(PUBLIC, "stores.json"), sisterStores.filter((st) => live.has(st.key)).map(({ key, name, base, market }) => ({ key, name, base, market })));
  }
  // A product that had a page and lost it, for any reason (the focus, its group's age, TCGCSV no longer listing it),
  // 301s to its set or its game (lib/culled.ts, lib/import/continuity.ts); one that is back leaves the list.
  if (SITE.catalogFocus) {
    const culled = updateCulled({ existing: readJson<CulledMap>(path.join(PUBLIC, "culled.json"), {}), prev: prevCatalog, kept: products, setsToday: loaded.sets });
    writeJson(path.join(PUBLIC, "culled.json"), culled);
  }
  writePrices(prices.byId, products);
  fs.rmSync(path.join(PUBLIC, "prices.json"), { force: true });
  writeJson(path.join(PUBLIC, "meta.json"), meta);
  writeJson(path.join(PUBLIC, "ebay-picks.json"), picks);
  writeJson(path.join(STATE, "ebay.json"), ebayState);
  writeJson(path.join(STATE, "ebay-usage.json"), usage);
  console.log(`[done] ${meta.counts.cards} cards, ${meta.counts.sealed} sealed, ${offerCount} offers`);
}

const CRAWL_RUN_MAX_AGE_H = 6; // a listings file older than this is not today's crawl
const CRAWL_CARRY_H = 72;

/** Adds our own crawl's offers (and the rows carried for its stores not read this run) to the sisters' result. */
function mergeOwnCrawl(a: {
  res: { offers: Map<number, Offer[]>; stores: StoreConfig[] };
  products: Catalog["products"];
  sets: Catalog["sets"];
  prevMeta: Meta | null;
  prevById: Prices["byId"];
  now: Date;
  crawlOffers: WeakSet<Offer>;
  inBand: (id: number, cents: number, market: Market) => boolean;
  inBandWide: (id: number, cents: number, market: Market) => boolean;
  launch?: PickContext["launch"];
  singleCard?: PickContext["singleCard"];
}): CrawlMeta {
  const { res, products, sets, prevMeta, now } = a;
  // The shops that sent a Google Shopping feed (data/crawl/feeds.json) are own stores too: listed here so their rows are
  // carried for 72 hours when the feed is not read (lib/import/feed.ts).
  const feedShops: CrawlStore[] = [];
  const feedList = readJson<unknown>(path.join(process.cwd(), "data", "crawl", "feeds.json"), []);
  for (const f of (Array.isArray(feedList) ? feedList : []) as FeedStore[]) {
    try {
      feedShops.push({ host: new URL(f.base).hostname.replace(/^www\./, ""), key: f.key, name: f.name, base: f.base, market: f.market, line: "feed", handles: [], probedAt: "", own: true });
    } catch {}
  }
  const entries = [...readJson<CrawlStore[]>(path.join(process.cwd(), "data", "crawl", "stores.json"), []), ...feedShops];
  let run = readJson<CrawlRun | null>(path.join(process.cwd(), "data", "crawl", "listings.json"), null);
  if (run && !(now.getTime() - Date.parse(run.at) <= CRAWL_RUN_MAX_AGE_H * 3_600_000)) {
    console.warn(`[crawl] data/crawl/listings.json is from ${run.at}: not this run's, ignored`);
    run = null;
  }
  // Own stores (data/crawl/own-stores.json) are read for every game; one a sister now lists is left to the sister.
  const sisterIdents = new Set(res.stores.map((s) => storeIdentity(s.base, s.market)));
  const ownIdents = new Set(entries.filter((e) => e.own).map((e) => storeIdentity(e.base, e.market)).filter((id) => !sisterIdents.has(id)));
  const ownLines = new Set((SITE.lines ?? []).filter((l) => l.crawl || l.ownCrawl).map((l) => l.id));
  // The sisters' stores are read for the uncovered games and the gap games (GameLine.gapCrawl; the probe never reads a
  // store for a gap game its own sister lists, and addCrawlOffers leaves any product a sister already prices there).
  const sisterStoreLines = new Set((SITE.lines ?? []).filter((l) => l.crawl || (l.gapCrawl && l.ownCrawl)).map((l) => l.id));
  const lineOfSet = new Map(sets.map((st) => [st.id, st.line]));
  const all = new Map(products.map((p) => [p.id, p]));
  const lineOf = (p: { setId: number }) => lineOfSet.get(p.setId);
  const indexes = new Map<string, MatchIndex>();
  const indexOf = (line: string) => {
    if (!indexes.has(line)) {
      const ss = sets.filter((st) => st.line === line);
      const ids = new Set(ss.map((st) => st.id));
      const own = (SITE.lines ?? []).find((l) => l.id === line);
      const numberedSets = own?.numberedSets;
      const seriesSets = own?.seriesSets;
      indexes.set(line, crawlIndex(products.filter((p) => ids.has(p.setId)), ss, SITE.numberStyle, { rarityMustAgree: SITE.rarityMustAgree, rarityAliases: SITE.rarityAliases, setEditions: SITE.setEditions, numberedSets, seriesSets }));
    }
    return indexes.get(line)!;
  };
  const storesOf = [...new Map([...entries, ...(run?.stores ?? [])].map((s) => [storeIdentity(s.base, s.market), s])).values()];
  const { keyOf, added } = crawlStoreKeys(res.stores, storesOf);
  // AI placements recorded in shadow mode (scripts/ai-shadow-match.ts), used only when AI_SHADOW_LIVE=1. The cache is one
  // file the workflow copies from the ai-shadow branch; unset or unreadable means no AI placements, never an error.
  let ai: Map<string, { id: number; pass: boolean; reasons: string[] }> | undefined;
  if (process.env.AI_SHADOW_LIVE === "1") {
    const cache = readJson<Record<string, { id: number | null; guard?: { pass: boolean; reasons: string[] } }>>(path.join(process.cwd(), "data", "crawl", "ai-shadow-cache.json"), {});
    ai = new Map();
    for (const [k, d] of Object.entries(cache)) if (d.id !== null && d.guard) ai.set(k, { id: d.id, pass: d.guard.pass, reasons: d.guard.reasons });
    console.log(`[crawl] AI shadow placements live: ${ai.size} decisions`);
  }
  // GameLine.alsoIn: a game whose products shops file under another game's collection, taken there by id only, at a
  // shop its covering sister does not list (a sister whose list is not checked out: nowhere).
  const hostsByLine = process.env.SISTER_DIR ? sisterHostsByLine(process.env.SISTER_DIR) : new Map<string, Set<string> | null>();
  const alsoIn = new Map((SITE.lines ?? []).filter((l) => l.alsoIn?.length).map((l) => [l.id, new Set(l.alsoIn)]));
  const alsoTake = (line: string, lines: readonly string[], host: string): boolean => {
    const from = alsoIn.get(line);
    const hosts = hostsByLine.get(line);
    return !!from && !!hosts && !hosts.has(host) && lines.some((x) => from.has(x));
  };
  const got = run ? takeCrawl(run, { products: all, lineOf, indexOf, inBand: a.inBand, ai, inBandWide: a.inBandWide, alsoTake, launch: a.launch, singleCard: a.singleCard }, keyOf) : { offers: new Map<number, Offer[]>(), fresh: new Map<string, Set<number>>(), taken: 0, refused: {}, listings: 0 };
  const readOk = new Set((run?.stores ?? []).filter((s) => s.ok).map((s) => storeIdentity(s.base, s.market)));
  const seen: Record<string, string> = { ...(prevMeta?.crawl?.seen ?? {}) };
  for (const id of readOk) seen[id] = run!.at;
  // Every store this run asked anything, read or not: the next run starts with the stores tried longest ago, so one
  // that keeps hitting its cap does not go first on every run.
  const tried: Record<string, string> = { ...(prevMeta?.crawl?.tried ?? {}) };
  for (const s of run?.stores ?? []) if (s.requests > 0) tried[storeIdentity(s.base, s.market)] = run!.at;
  // Forget stores no longer in the probe's list.
  const listed = new Set(storesOf.map((s) => storeIdentity(s.base, s.market)));
  for (const id of Object.keys(seen)) if (!listed.has(id)) delete seen[id];
  for (const id of Object.keys(tried)) if (!listed.has(id)) delete tried[id];
  const prevKeyOf = new Map(readJson<StoreConfig[]>(path.join(PUBLIC, "stores.json"), []).map((s) => [storeIdentity(s.base, s.market), s.key]));
  const carry = carryCrawl({
    stores: storesOf,
    readOk,
    seen,
    keyOf,
    prevById: a.prevById,
    prevKeyOf,
    crawledProduct: (id, ident) => {
      const p = all.get(id);
      const line = p && lineOf(p);
      return !!line && (ownIdents.has(ident) ? ownLines : sisterStoreLines).has(line);
    },
    fresh: got.fresh,
    now,
    maxAgeH: CRAWL_CARRY_H,
  });
  const used = new Set<string>();
  let shadowed = 0;
  for (const src of [got.offers, carry.offers]) {
    const r = addCrawlOffers(res.offers, src, a.crawlOffers);
    for (const k of r.used) used.add(k);
    shadowed += r.shadowed;
  }
  if (shadowed) console.log(`[crawl] ${shadowed} crawl rows left to a sister's own row for the same store and product`);
  for (const st of added) if (used.has(st.key)) res.stores.push(st);
  res.stores.sort((x, y) => x.key.localeCompare(y.key));
  const stopped: Record<string, number> = {};
  for (const s of run?.stores ?? []) if (!s.ok) { const r = (s.reason ?? "unknown").split(":")[0]; stopped[r] = (stopped[r] ?? 0) + 1; }
  const meta: CrawlMeta = {
    at: run?.at ?? prevMeta?.crawl?.at ?? null,
    ran: !!run,
    listed: entries.length,
    stores: storesOf.length,
    read: readOk.size,
    partial: (run?.stores ?? []).filter((s) => !s.ok && s.partial).length,
    stopped,
    requests: run?.requests ?? 0,
    budget: run?.budget ?? 0,
    listings: got.listings,
    taken: got.taken,
    titled: got.titled ?? 0,
    ...(got.aiTaken ? { aiTaken: got.aiTaken } : {}),
    ...(got.alsoTaken ? { alsoTaken: got.alsoTaken } : {}),
    ...(got.launchTaken ? { launchTaken: got.launchTaken } : {}),
    refused: got.refused,
    ...(got.refusedDetail ? { refusedDetail: got.refusedDetail } : {}),
    ...(got.takenByLine ? { takenByLine: got.takenByLine } : {}),
    ...(got.lineFunnel ? { lineFunnel: got.lineFunnel } : {}),
    offers: 0,
    carried: carry.carried,
    seen,
    tried,
  };
  console.log(`[crawl] ${run ? `run of ${run.at}: ${meta.read} of ${meta.stores} stores read, ${meta.requests} requests, ${got.listings} listings, ${got.taken} taken` : "no crawl run this import"}; ${carry.carried} rows carried; refused ${JSON.stringify(got.refused)}`);
  return meta;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
