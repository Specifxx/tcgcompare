// Live data inside blog posts, so "updated daily" is true without anyone
// editing them. Tokens in a post's html:
//   {{price:ID}}             TCGplayer market price of product ID
//   {{toplist:SETID:N}}      table of the N most valuable cards in a set
//   {{topall:N}}             the N most valuable cards in the game
//   {{rarity:NAME:N}}        the N most valuable cards of one rarity
//   {{sealed:SETID}}         the set's sealed products, cheapest in-stock offer
//   {{card:ID}}              link to a product page with its name
//   {{study:buy:GAME}}       which product to buy: per kind, the newest in stock (lib/buy-guide.ts)
//   {{study:boxes}} / {{study:beat}} / {{study:boxbuy}}   per-game tables (lib/game-study.ts); {{fact:KEY}} one figure from them
//   {{study:blackfriday}} / {{study:blackfridayboxes}} / {{bf:US}}   now against Black Friday weekend (lib/black-friday-check.ts)
//   {{boxanswer:GAME,GAME}}  one sentence: the newest booster box's price in each of those games (lib/game-study.ts)
//   {{study:cases:GAME}} / {{caseanswer:GAME}}   sealed cases per box against the cheapest single box (lib/game-study.ts)
//   {{attrstats:FACET}}      per value of an attribute hub (SITE.cardHubs): cards, median, $10+, most valuable
import { byValue, priceOf, productById, products, productsInSet, refCents, setById, summaryOf } from "./data";
import { money, pct } from "./format";
import { shortName } from "./names";
import { escapeHtml } from "./html";
import { sourceNameServer } from "./sources";
import type { Product } from "./site-types";
import { facetStats } from "./hubs";
import { beatTable, boxAnswerToday, boxBuyTable, boxTable, caseAnswer, caseTable, fact, productFigure, setBoxTable, variantTable } from "./game-study";
import { buyTable } from "./buy-guide";
import { blackFridayBoxes, blackFridayFact, blackFridayTable } from "./black-friday-check";

function table(rows: Product[], withSet: boolean): string {
  // A sealed-only catalogue has no cards: the table is left out rather than drawn empty.
  if (!rows.length) return "";
  const tr = rows
    .map((p, i) => {
      const e = summaryOf(p.id);
      return `<tr><td>${i + 1}</td><td><a href="/card/${p.slug}">${escapeHtml(shortName(p.name))}</a>${p.number ? ` <span style="opacity:.6">${escapeHtml(p.number)}</span>` : ""}</td>${withSet ? `<td>${escapeHtml(setById(p.setId)?.name ?? "")}</td>` : ""}<td>${escapeHtml(p.rarity ?? "")}</td><td><b>${money(refCents(p.id))}</b></td><td>${pct(e.change7d)}</td></tr>`;
    })
    .join("");
  return `<table><thead><tr><th>#</th><th>Card</th>${withSet ? "<th>Set</th>" : ""}<th>Rarity</th><th>Market</th><th>7d</th></tr></thead><tbody>${tr}</tbody></table>`;
}

/** Rows that are not a store: TCGplayer's reference, and the marketplaces this site never prices. */
const NOT_STORE = new Set(["tcgplayer", "ebay", "amazon"]);

export function renderPost(html: string): string {
  return html
    .replace(/\{\{price:(\d+)\}\}/g, (_, id) => money(refCents(Number(id))))
    .replace(/\{\{card:(\d+)\}\}/g, (_, id) => {
      const p = productById(Number(id));
      return p ? `<a href="/card/${p.slug}">${escapeHtml(shortName(p.name))}</a>` : "";
    })
    .replace(/\{\{toplist:(\d+):(\d+)\}\}/g, (_, s, n) => table(byValue(productsInSet(Number(s)).filter((p) => p.kind === "card")).slice(0, Number(n)), false))
    .replace(/\{\{topall:(\d+)\}\}/g, (_, n) => table(byValue(products().filter((p) => p.kind === "card")).slice(0, Number(n)), true))
    .replace(/\{\{rarity:([^:}]+):(\d+)\}\}/g, (_, r, n) => table(byValue(products().filter((p) => p.kind === "card" && p.rarity === r)).slice(0, Number(n)), true))
    .replace(/\{\{boxanswer:([a-z0-9,]+)\}\}/g, (_, ids) => boxAnswerToday(ids))
    .replace(/\{\{study:boxes\}\}/g, () => boxTable())
    .replace(/\{\{study:beat\}\}/g, () => beatTable())
    .replace(/\{\{study:blackfriday\}\}/g, () => blackFridayTable())
    .replace(/\{\{study:blackfridayboxes\}\}/g, () => blackFridayBoxes())
    .replace(/\{\{bf:([A-Z]{2})(?::([a-z]+))?\}\}/g, (_, c, w) => blackFridayFact(c, w))
    .replace(/\{\{study:boxbuy\}\}/g, () => boxBuyTable())
    .replace(/\{\{study:buy:([a-z0-9]+)\}\}/g, (_, g) => buyTable(g))
    .replace(/\{\{study:setboxes:([a-z0-9]+)\}\}/g, (_, g) => setBoxTable(g))
    .replace(/\{\{study:cases:([a-z0-9]+)\}\}/g, (_, g) => caseTable(g))
    .replace(/\{\{caseanswer:([a-z0-9]+)\}\}/g, (_, g) => caseAnswer(g))
    .replace(/\{\{study:variant:([a-z0-9]+):([A-Za-z]+)\}\}/g, (_, g, w) => variantTable(g, w))
    .replace(/\{\{ratio:(\d+):(\d+)\}\}/g, (_, a, b) => {
      const x = refCents(Number(a)), y = refCents(Number(b));
      return x && y ? `${(x / y).toFixed(1)}×` : "";
    })
    .replace(/\{\{figure:(\d+)\}\}/g, (_, id) => productFigure(Number(id)))
    .replace(/\{\{fact:([a-zA-Z]+(?::[a-z0-9]+)?)\}\}/g, (_, k) => fact(k))
    .replace(/\{\{attrstats:([a-z0-9-]+)\}\}/g, (_, f) => {
      const rows = facetStats(f)
        .map((r) => `<tr><td><a href="/cards/${f}/${r.hub.slug}">${escapeHtml(r.hub.label)}</a></td><td>${r.count}</td><td>${money(r.median)}</td><td>${r.over10}</td><td>${r.top ? `<a href="/card/${r.top.slug}">${escapeHtml(shortName(r.top.name))}</a> ${money(refCents(r.top.id))}` : "—"}</td></tr>`)
        .join("");
      return rows ? `<table><thead><tr><th></th><th>Cards</th><th>Median</th><th>$10+</th><th>Most valuable</th></tr></thead><tbody>${rows}</tbody></table>` : "";
    })
    .replace(/\{\{sealed:(\d+)\}\}/g, (_, s) => {
      const rows = byValue(productsInSet(Number(s)).filter((p) => p.kind === "sealed"))
        .map((p) => {
          // A US$ store first, so the row sits beside TCGplayer's US$ market price; another currency only when no US store has it
          // (2026-12-04: Flowing Fists read "£50.00 at Dice Cup" against a $127 market, because offers sort by cents across currencies).
          const stores = priceOf(p.id).offers.filter((o) => o.inStock && o.cents > 0 && !NOT_STORE.has(o.source));
          const us = stores.filter((o) => o.market === "US" && o.currency === "USD").sort((a, b) => a.cents - b.cents);
          const best = us[0] ?? stores[0];
          return `<tr><td><a href="/card/${p.slug}">${escapeHtml(shortName(p.name))}</a></td><td>${money(refCents(p.id))}</td><td>${best ? `${money(best.cents, best.currency)} at ${escapeHtml(sourceNameServer(best))}` : "—"}</td></tr>`;
        })
        .join("");
      return `<table><thead><tr><th>Product</th><th>TCGplayer market</th><th>Cheapest store (US first)</th></tr></thead><tbody>${rows}</tbody></table>`;
    });
}
