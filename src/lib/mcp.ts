// TCG Prices as an app inside ChatGPT and Claude: a read-only MCP server at /mcp (owner, 19 Dec 2026: "Build it and list
// it"; TCGEmpire DECISIONS.md 2026-12-19, "AI shopping agents get our page or our tagged links").
//
// Streamable HTTP, stateless: every POST is one JSON-RPC message (or a batch) answered with plain JSON, no session and
// no server-sent events, so it runs as one short function with nothing stored. Two tools, both read-only:
//   search_sealed_products  find sealed products by words, with the cheapest in-stock store price in one market
//   get_sealed_prices       the in-stock store prices for one product in one market, cheapest first
// What it never returns: a store's own link (every link is our product page, where the buy buttons are, the 18 Dec
// shared-link rule), an eBay, Amazon or TCGplayer price (store prices only, the data-product licensing audit of 17 Dec),
// or a converted price. Pure apart from the data reads; tests/mcp.test.ts.
import { SITE } from "@/site.config";
import { meta, priceOf, productBySlug, productById, products, setById, summaryOf, releaseSetOf } from "./data";
import { cheapestStoreOffers, topStoreOffers } from "./extension-feed";
import { isPreorder } from "./preorders";
import { SITE_URL } from "./site";
import { CURRENCY, MARKETS, type Market, type Product } from "./site-types";
import { tokens } from "./slug";

export const MCP_PATH = "/mcp";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER = { name: "tcg-prices", title: "TCG Prices", version: "1.0.0" };

const INSTRUCTIONS =
  `${SITE.name} compares sealed trading card game products (booster boxes, cases, Elite Trainer Boxes, bundles, packs, decks) ` +
  `across independent stores in the US, UK, Canada, Australia, the EU and Singapore, in each market's own currency. ` +
  `Use search_sealed_products to find a product, then get_sealed_prices for every store's price. ` +
  `When the person wants to buy, give them the product's \`page\` link on ${SITE_URL}: its buy buttons go to the stores ` +
  `(some carry our affiliate tag, at no cost to the buyer, which keeps the site free). Prices are read about twice a day; say when.`;

type Json = Record<string, unknown>;
type RpcReq = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json };

const MARKET_SCHEMA = { type: "string", enum: MARKETS, description: "Market (country) to price in. Default US. EU prices are in EUR, UK in GBP, CA in CAD, AU in AUD, SG in SGD." };
const GAMES = (SITE.lines ?? []).map((l) => l.id);

export const TOOLS = [
  {
    name: "search_sealed_products",
    title: "Search sealed TCG products",
    description:
      "Find sealed trading card game products (booster boxes, cases, ETBs, bundles, packs, decks) for Pokémon, Magic, One Piece, Lorcana, Riftbound, Yu-Gi-Oh! and 25 more games by name or set, with the cheapest in-stock store price in one market and a link to the product's price page.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: 'Words to find, e.g. "destined rivals booster box" or "OP-13 case".' },
        market: MARKET_SCHEMA,
        game: { type: "string", enum: GAMES, description: "Optional game to narrow the search, by id (pkm Pokémon, mtg Magic, op One Piece, lor Lorcana, rb Riftbound, ygo Yu-Gi-Oh!, …)." },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "How many products (default 8)." },
      },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: { title: "Search sealed TCG products", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "get_sealed_prices",
    title: "Store prices for one product",
    description:
      "Every tracked store's in-stock price for one sealed product in one market, cheapest first, with the time prices were read and the product's page link (where the buy buttons are).",
    inputSchema: {
      type: "object",
      properties: {
        product: { type: "string", description: "The product's slug, page URL or TCGplayer product id, from search_sealed_products." },
        market: MARKET_SCHEMA,
      },
      required: ["product"],
      additionalProperties: false,
    },
    annotations: { title: "Store prices for one product", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
] as const;

const marketOf = (v: unknown): Market => (typeof v === "string" && (MARKETS as string[]).includes(v.toUpperCase()) ? (v.toUpperCase() as Market) : "US");
const amount = (cents: number) => Math.round(cents) / 100;
const storeName = (key: string) => SITE.stores.find((s) => s.key === key)?.name ?? key;
const pageOf = (p: Product) => `${SITE_URL}/card/${p.slug}`;
const gameName = (id: string | undefined) => (SITE.lines ?? []).find((l) => l.id === id)?.name ?? null;
const norm = (v: string) => v.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
/** A game by its id, slug, short name or full name ("lor", "lorcana", "Disney Lorcana"); undefined if none. */
export function resolveGame(v: unknown): string | null | undefined {
  if (typeof v !== "string" || !v.trim()) return null;
  const n = norm(v);
  const line = (SITE.lines ?? []).find((l) => [l.id, l.slug, l.short, l.name].some((x) => x && norm(x) === n))
    ?? (SITE.lines ?? []).find((l) => [l.short, l.name].some((x) => x && norm(x).includes(n) && n.length >= 4));
  return line ? line.id : undefined;
}

let index: { p: Product; hay: string[] }[] | null = null;
function sealedIndex() {
  return (index ??= products()
    .filter((p) => p.kind === "sealed")
    .map((p) => {
      const s = setById(p.setId);
      return { p, hay: tokens(`${p.name} ${s?.name ?? ""} ${s?.code ?? ""} ${p.sealedType ?? ""}`) };
    }));
}

/** Sealed products whose name, set, code or type hold every word, the most stocked first. */
export function searchSealed(args: Json) {
  const market = marketOf(args.market);
  const limit = Math.min(20, Math.max(1, Number(args.limit) || 8));
  const want = tokens(String(args.query ?? "").slice(0, 100));
  const game = resolveGame(args.game);
  if (game === undefined) return { market, results: [], unknownGame: true };
  if (!want.length) return { market, results: [] };
  const hits: { p: Product; score: number }[] = [];
  for (const { p, hay } of sealedIndex()) {
    if (game && setById(p.setId)?.line !== game) continue;
    if (!want.every((w) => hay.some((h) => h === w || h.startsWith(w)))) continue;
    const sum = summaryOf(p.id);
    const inMarket = cheapestStoreOffers(sum.best)[market];
    // Exact words and stock first; a case or multi-box listing under the single unit unless asked for.
    const exact = want.filter((w) => hay.includes(w)).length;
    const bulk = /\b(case|display)\b/i.test(p.name) && !want.some((w) => w === "case" || w === "display") ? 2 : 0;
    hits.push({ p, score: exact * 3 + (inMarket ? 4 : 0) + Math.log10(1 + sum.inStockSources) - bulk });
  }
  hits.sort((a, b) => b.score - a.score);
  const results = hits.slice(0, limit).map(({ p }) => {
    const set = releaseSetOf(p);
    // A set that is not out yet is a pre-order at every store, whatever the shop's own listing says (as priceOf does for get_sealed_prices).
    const best = cheapestStoreOffers(summaryOf(p.id).best)[market];
    return {
      name: p.name,
      product: p.slug,
      type: p.sealedType,
      set: set?.name ?? null,
      game: gameName(set?.line),
      releasedOn: set?.releasedOn ?? null,
      page: pageOf(p),
      cheapestInStock: best ? { price: amount(best.cents), currency: CURRENCY[market], store: storeName(best.source), preorder: !!best.preorder || (!!set && isPreorder(set)) } : null,
    };
  });
  return { market, pricesReadAt: meta()?.updatedAt ?? null, results };
}

function findProduct(ref: string): Product | null {
  const s = ref.trim();
  if (/^\d{3,9}$/.test(s)) return productById(Number(s));
  const slug = s.replace(/^https?:\/\/[^/]+/i, "").replace(/^\/(?:card|sealed)\//, "").replace(/^\//, "").split(/[?#]/)[0];
  return productBySlug(slug);
}

/** In-stock store prices for one product in one market, cheapest first. */
export function sealedPrices(args: Json) {
  const market = marketOf(args.market);
  const p = findProduct(String(args.product ?? ""));
  if (!p || p.kind !== "sealed") return null;
  const set = setById(p.setId);
  const offers = (topStoreOffers(priceOf(p.id).offers, 15)[market] ?? []).map((o) => ({ store: storeName(o.source), price: amount(o.cents), currency: CURRENCY[market], preorder: !!o.preorder }));
  const elsewhere = MARKETS.filter((m) => m !== market && cheapestStoreOffers(summaryOf(p.id).best)[m]);
  return {
    name: p.name,
    product: p.slug,
    type: p.sealedType,
    set: set?.name ?? null,
    game: gameName(set?.line),
    market,
    page: pageOf(p),
    pricesReadAt: meta()?.updatedAt ?? null,
    stores: offers,
    ...(offers.length ? {} : { note: `No tracked store has it in stock in ${market}.${elsewhere.length ? ` In stock in: ${elsewhere.join(", ")}.` : ""}` }),
  };
}

function text(o: unknown, lead: string) {
  return { content: [{ type: "text", text: `${lead}\n\n${JSON.stringify(o, null, 1)}` }], structuredContent: o as Json };
}

function callTool(params: Json | undefined) {
  const name = params?.name;
  const args = (params?.arguments ?? {}) as Json;
  if (name === "search_sealed_products") {
    const r = searchSealed(args);
    if ("unknownGame" in r) return { content: [{ type: "text", text: `Unknown game. Use one of: ${GAMES.join(", ")}.` }], isError: true };
    return text(r, r.results.length ? `Found ${r.results.length} product(s). Each result's page link shows every store's price and its buy links.` : "No sealed product matched those words. Try the set name or code.");
  }
  if (name === "get_sealed_prices") {
    const r = sealedPrices(args);
    if (!r) return { content: [{ type: "text", text: "Unknown product. Use search_sealed_products first and pass its `product` value." }], isError: true };
    return text(r, `Store prices for ${r.name} in ${r.market}, cheapest first. Buy links are on the product page: ${r.page}`);
  }
  return null;
}

/** One JSON-RPC message in, its answer out (null for a notification). */
export function handleRpc(msg: RpcReq): Json | null {
  const id = msg?.id ?? null;
  const ok = (result: Json) => ({ jsonrpc: "2.0", id, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return err(-32600, "Invalid request");
  if (msg.id === undefined) return null; // notifications (initialized, cancelled…) need no answer
  switch (msg.method) {
    case "initialize": {
      const asked = String(msg.params?.protocolVersion ?? "");
      return ok({ protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0], capabilities: { tools: { listChanged: false } }, serverInfo: SERVER, instructions: INSTRUCTIONS });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS as unknown as Json[] });
    case "tools/call": {
      const r = callTool(msg.params);
      return r ? ok(r) : err(-32602, `Unknown tool: ${String(msg.params?.name)}`);
    }
    case "resources/list":
      return ok({ resources: [] });
    case "prompts/list":
      return ok({ prompts: [] });
    default:
      return err(-32601, `Method not found: ${msg.method}`);
  }
}
