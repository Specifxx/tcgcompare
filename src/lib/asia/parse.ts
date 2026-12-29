// Reads the box lists of shops in Japan and Korea (scripts/asia-import.ts). One reader per shop platform, each taking the saved page and
// giving back what the shop itself prints: name, price, stock, photo and address. A tile a reader cannot read whole is left out.

export interface Listing {
  title: string;
  /** In the shop's own currency, whole units (yen and won have no cents); other currencies in cents. */
  price: number;
  inStock: boolean;
  url: string;
  image?: string;
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
export const text = (h: string) =>
  h
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#?\w+);/g, (m, e: string) => ENT[e] ?? (/^#x/i.test(e) ? String.fromCodePoint(parseInt(e.slice(2), 16)) : /^#\d/.test(e) ? String.fromCodePoint(+e.slice(1)) : m))
    .replace(/\s+/g, " ")
    .trim();
const num = (s: string | undefined) => (s ? parseInt(s.replace(/[^\d]/g, ""), 10) || 0 : 0);
const abs = (u: string | undefined, base: string) => {
  if (!u) return undefined;
  try {
    const v = new URL(u.replace(/&amp;/g, "&"), base);
    return v.protocol === "https:" ? v.href : undefined;
  } catch {
    return undefined;
  }
};
const parts = (html: string, start: RegExp) => {
  const at = [...html.matchAll(start)].map((m) => m.index!);
  return at.map((i, n) => html.slice(i, Math.min(at[n + 1] ?? i + 8000, i + 8000)));
};
const whole = (rows: (Omit<Listing, "url"> & { url?: string })[]): Listing[] => rows.filter((l): l is Listing => !!l.title && l.price > 0 && !!l.url);

/** Ochanoko (Japan: Shinsoku). */
export function ochanoko(html: string, base: string): Listing[] {
  return whole(
    parts(html, /class="item_data"/g)
    .map((b) => ({
      title: text(/class="goods_name"[^>]*>([\s\S]*?)<\/span>/.exec(b)?.[1] ?? ""),
      price: num(/class="figure"[^>]*>([\s\S]*?)<\/span>/.exec(b)?.[1]),
      inStock: /在庫数/.test(b) && !/soldout|在庫なし|売り切れ|SOLD ?OUT/i.test(b),
      url: abs(/<a href="([^"]+)"/.exec(b)?.[1], base),
      image: abs(/data-src="([^"]+)"/.exec(b)?.[1], base),
    })),
  );
}

/** Cafe24 (Korea: TCGBOX, TCG24, Decodeco). */
export function cafe24(html: string, base: string): Listing[] {
  return whole(
    parts(html, /id="anchorBoxId_\d+"/g)
    .map((b) => {
      const name = /class="name"[^>]*>\s*(?:<a[^>]*>)?([\s\S]*?)<\/a>/.exec(b)?.[1] ?? "";
      return {
        title: text(name).replace(/^상품명\s*:\s*/, ""),
        price: num(/판매가[\s\S]{0,200}?([\d,]{4,})\s*원/.exec(b)?.[1] ?? /ec-data-price="(\d+)"/.exec(b)?.[1]),
        inStock: !/품절|soldout|sold out/i.test(b),
        url: abs(/<a href="(\/product\/[^"]+)"/.exec(b)?.[1]?.replace(/\/category\/.*$/, "/"), base),
        image: abs(/<img src="([^"]+)" id="eListPrdImage/.exec(b)?.[1], base),
      };
    }),
  );
}

/** MakeShop as Toreca Ace draws it (Japan). */
export function makeshop(html: string, base: string): Listing[] {
  return whole(
    parts(html, /class="Category_ItemList_Img"/g)
    .map((b) => ({ b, at: html.indexOf(b) }))
    .map(({ b, at }) => ({
      title: text(/Category_ItemList_Name">([\s\S]*?)<\/h3>/.exec(b)?.[1] ?? ""),
      price: num(/<strong>([\d,]+)<\/strong>/.exec(b)?.[1]),
      inStock: /在庫あり|在庫僅か|残り/.test(b) && !/在庫なし|売り切れ/.test(/Category_ItemList_StockText">([\s\S]*?)<\/div>/.exec(b)?.[1] ?? ""),
      url: abs([...html.slice(Math.max(0, at - 300), at).matchAll(/href="([^"]*\/view\/item\/[^"]+)"/g)].at(-1)?.[1], base),
      image: abs(/<img src="([^"]+)"/.exec(b)?.[1], base),
    })),
  );
}

/** EC-CUBE as Fukufuku Toreka draws it (Japan). */
export function eccube(html: string, base: string): Listing[] {
  return whole(
    parts(html, /class="product-list__item__img"/g)
    .map((b) => ({
      title: text(/product-list__item__title--name[^>]*>([\s\S]*?)<\/a>/.exec(b)?.[1] ?? ""),
      price: num(/table--price">\s*￥([\d,]+)/.exec(b)?.[1]),
      inStock: /add_cart/.test(b) && !/売り切れ|在庫なし|SOLD ?OUT/i.test(b),
      url: abs(/href="([^"]*\/products\/detail\/\d+)"/.exec(b)?.[1], base),
      image: abs(/<img class="lazy" src="([^"]+)"/.exec(b)?.[1], base),
    })),
  );
}

interface ShopifyProduct {
  title: string;
  handle: string;
  images?: { src: string }[];
  variants: { price: string; available?: boolean }[];
}
/** Shopify's products.json. A listing with several variants is several products: left out. */
export function shopify(json: { products?: ShopifyProduct[] } | null, base: string, cents: boolean): Listing[] {
  return whole(
    (json?.products ?? [])
    .filter((p) => p.variants?.length === 1)
    .map((p) => ({
      title: p.title.trim(),
      price: Math.round(parseFloat(p.variants[0].price) * (cents ? 100 : 1)) || 0,
      inStock: p.variants[0].available === true,
      url: `${base}/products/${p.handle}`,
      image: p.images?.[0]?.src,
    })),
  );
}
