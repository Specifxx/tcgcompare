// Reads the eBay rows this site holds, and every product's own name, against today's title rules. No network, no eBay call,
// nothing written. Run it after changing a rule in lib/import/ebay-title.ts or listingMatches (lib/import/ebay.ts), and read
// what it prints by eye: a rule that refuses right listings hides a price, one that lets a wrong one through shows a false price.
//
//   npx tsx scripts/ebay-title-audit.ts           the saved rows the rules or the price band refuse, and why
//   npx tsx scripts/ebay-title-audit.ts --pairs   also which products' names pass as another product's title (about 40 s)
//
// The first import after a rule changes drops the refused rows by itself (scripts/import-all.ts), so read them before it.
import fs from "node:fs";
import path from "node:path";
import { SITE } from "@/site.config";
import type { Catalog, Market, Product } from "@/lib/site-types";
import { CURRENCY } from "@/lib/site-types";
import { listingMatches, useListingNames, useSetEditions, type EbayState } from "@/lib/import/ebay";
import { listingNames, refusedTitle } from "@/lib/import/ebay-title";
import { ebayBandOf } from "@/lib/import/sanity";
import { referenceCents, sealedTypeOf } from "@/lib/import/tcgcsv";
import { readAllPrices } from "@/lib/price-store";

const read = <T,>(f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", f), "utf8")) as T;
const cat = read<Catalog>("public/catalog.json");
const { fx } = read<{ fx: Record<string, number> }>("public/meta.json");
const state = read<EbayState>("state/ebay.json");
const prices = readAllPrices();
useSetEditions(cat.sets);
useListingNames(cat.products, cat.sets);
const names = listingNames(cat.products, cat.sets, SITE.lines);

let rows = 0;
const refused: string[] = [];
for (const p of cat.products) {
  for (const [market, e] of Object.entries(state[p.id] ?? {}) as [Market, EbayState[string][Market]][]) {
    if (!e?.offer) continue;
    rows++;
    const { title = "", cents, shippingCents } = e.offer;
    const band = ebayBandOf(prices[p.id]?.offers, market, prices[p.id] ? referenceCents(prices[p.id].tcg) : null, fx[CURRENCY[market]] ?? 1);
    const total = cents + (shippingCents ?? 0);
    const why = refusedTitle(p, title, names) ?? (!listingMatches(p, title) ? "listingMatches" : total < band.min ? "price: too low" : total > band.max ? "price: too high" : null);
    if (why) refused.push([why, market, (total / 100).toFixed(2), p.name, title].join("\t"));
  }
}
console.log(refused.sort().join("\n"));
console.log(`${refused.length} of ${rows} saved eBay rows refused`);

if (process.argv.includes("--pairs")) {
  const line = new Map(cat.sets.map((s) => [s.id, s.line]));
  const groups = new Map<string, Product[]>();
  for (const p of cat.products) {
    if (p.kind !== "sealed") continue;
    const key = `${line.get(p.setId)}|${sealedTypeOf(p.name)}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  let pairs = 0;
  let taken = 0;
  for (const g of groups.values()) {
    for (const p of g) {
      const own = refusedTitle(p, p.name, names);
      if (own) console.log(`OWN NAME REFUSED\t${own}\t${p.name}`);
      for (const q of g) {
        if (p === q) continue;
        pairs++;
        if (listingMatches(p, q.name)) console.log(`TAKEN\t${p.name}\t<-\t${q.name}`, ++taken);
      }
    }
  }
  console.log(`${taken} of ${pairs} product names pass as another product's title`);
}
