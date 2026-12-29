import type { AsiaLine } from "./catalog";
import type { Edition } from "./match";

// The shops read for the Japanese, Korean and Chinese pages (scripts/asia-import.ts): only shops whose robots.txt lets us, through
// lib/import/polite-http.ts. A shop that blocks us (cardrush, yuyu-tei, dorasuta, amiami, hareruya2, torecacamp…) is never worked around.

export type AsiaCountry = "JP" | "KR" | "CA";
export interface AsiaList {
  path: string;
  /** null: boxes printed in Simplified Chinese (the Chinese home page's table). */
  line: AsiaLine | null;
  /** Null: the title has to say. */
  edition: Edition | null;
  boxesOnly?: boolean;
  /** Further pages of the list. */
  pages?: number;
}
export interface AsiaShop {
  key: string;
  name: string;
  /** The name as readers of each language know it, when it differs. */
  local?: Partial<Record<"ja" | "ko" | "zh", string>>;
  base: string;
  country: AsiaCountry;
  currency: "JPY" | "KRW" | "USD" | "CAD";
  platform: "ochanoko" | "makeshop" | "cafe24" | "shopify";
  /** The pages its prices belong on. A shop that sells abroad only is for the Chinese pages. */
  langs: ("ja" | "ko" | "zh")[];
  /** Its own settings say it ships to mainland China (Shopify's list of countries). */
  shipsCN?: boolean;
  lists: AsiaList[];
}

export const ASIA_SHOPS: AsiaShop[] = [
  {
    key: "shinsoku", name: "Card Shop Shinsoku", local: { ja: "カードショップ神速" }, base: "https://www.cardshop-shinsoku.jp", country: "JP", currency: "JPY", platform: "ochanoko", langs: ["ja"],
    lists: [
      { path: "/product-list/4", line: "pkj", edition: "ja", pages: 3 },
      { path: "/product-list/6", line: "op", edition: "ja", pages: 2 },
      { path: "/product-list/8", line: "fw", edition: "ja" },
      { path: "/product-list/48", line: "gun", edition: "ja", pages: 2 },
    ],
  },
  {
    key: "torecaace", name: "Toreca Ace", local: { ja: "トレカエース" }, base: "https://www.toreca-ace.com", country: "JP", currency: "JPY", platform: "makeshop", langs: ["ja"],
    lists: [
      { path: "/view/category/pokemon-pickup", line: "pkj", edition: "ja" },
      { path: "/view/category/onepiece-pickup", line: "op", edition: "ja" },
      { path: "/view/category/gundam_NEWBOX", line: "gun", edition: "ja" },
    ],
  },
  {
    key: "tcgbox", name: "TCGBOX", base: "https://tcgbox.co.kr", country: "KR", currency: "KRW", platform: "cafe24", langs: ["ko"],
    lists: [{ path: "/category/%ED%99%95%EC%9E%A5%ED%8C%A9-BOX/191/", line: "pkj", edition: "ko", boxesOnly: true }],
  },
  {
    key: "tcg24", name: "TCG24", base: "https://tcg24.co.kr", country: "KR", currency: "KRW", platform: "cafe24", langs: ["ko", "zh"],
    lists: [
      { path: "/product/list.html?cate_no=46", line: "pkj", edition: null, pages: 2 },
      { path: "/product/list.html?cate_no=52", line: "op", edition: null },
      { path: "/product/list.html?cate_no=46", line: null, edition: "cn" },
    ],
  },
  {
    key: "decodeco", name: "Decodeco", local: { ko: "데코데코" }, base: "https://deckodecko.com", country: "KR", currency: "KRW", platform: "cafe24", langs: ["ko"],
    lists: [
      { path: "/product/list.html?cate_no=150", line: "pkj", edition: "ja" },
      { path: "/product/list.html?cate_no=43", line: "op", edition: null },
    ],
  },
  {
    key: "samuraitcg", name: "SAMURAI TCG", base: "https://samuraitcg.shop", country: "JP", currency: "USD", platform: "shopify", langs: ["zh"], shipsCN: true,
    lists: (["pkj", "op", "fw", "gun"] as AsiaLine[]).map((line) => ({ path: "/collections/booster-box/products.json?limit=250", line, edition: "ja" as const })),
  },
  {
    key: "cardotaku", name: "CARDOTAKU", base: "https://www.cardotaku.com", country: "JP", currency: "JPY", platform: "shopify", langs: ["zh"],
    lists: [{ path: "/collections/pokemon-card-game-box/products.json?limit=250", line: "pkj", edition: "ja" }],
  },
  {
    key: "hobbiesville", name: "Hobbiesville", base: "https://hobbiesville.com", country: "CA", currency: "CAD", platform: "shopify", langs: ["zh"],
    lists: [{ path: "/collections/chinese-pokemon-cards/products.json?limit=250", line: null, edition: "cn" }],
  },
];
export const asiaShop = (key: string) => ASIA_SHOPS.find((s) => s.key === key) ?? null;
