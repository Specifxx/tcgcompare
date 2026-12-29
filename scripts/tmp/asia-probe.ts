import { StoreSession, RequestBudget, eachStore } from "../../src/lib/import/polite-http";
const H = `https://www.toretoku.jp https://www.cardshop-shinsoku.jp https://www.cardshop-hanjou.jp https://www.torezamunet.com https://www.toreca-ace.com https://www.torecacrown-shop.com https://shop.japan-toreca.com https://samuraiswordtokyo.com https://www.cardrush-pokemon.jp https://www.cardrush-op.jp https://yuyu-tei.jp https://www.hareruya2.com https://www.dorasuta.jp https://torecacamp-pokemon.com https://onepiece.fukufukutoreka.com https://pokemon.fukufukutoreka.com https://www.amiami.com https://otakurepublic.com https://www.pokemoncenter-online.com https://tokyo-tcg.com https://japan2uk.com https://plazajapan.com https://www.nin-nin-game.com https://tcgbox.co.kr https://tcg24.co.kr https://cardbase.co.kr https://deckodecko.com https://ptccollectibles.com https://www.cardnyang.com https://tcgshop.co.kr https://pokemonstore.co.kr https://www.ygoshop.co.kr https://korea-tcg.com https://onestoptcg.com https://www.cardotaku.com https://tcghobby.com https://pokeshopkorea.com https://hobbiesville.com`.split(/\s+/);
async function main() {
const budget = new RequestBudget(400);
await eachStore(H, async (base) => {
  const s = new StoreSession(base, { budget, perStoreCap: 7 });
  const o: Record<string, unknown> = { base };
  try {
    const home = await s.getText("/");
    if (home) {
      o.title = /<title[^>]*>([^<]*)/i.exec(home)?.[1].trim().slice(0, 80);
      o.plat = ["cdn.shopify.com","cafe24","imweb","makeshop","shop-pro.jp","futureshop","ec-cube","woocommerce","godomall","ochanoko","stores.jp","thebase","sixshop"].filter((w) => home.toLowerCase().includes(w));
      o.links = [...home.matchAll(/href="([^"]{2,120})"[^>]*>([^<]{0,40})/g)].filter((m) => /box|박스|booster|ボックス|未開封|부스터/i.test(m[1] + m[2])).slice(0, 8).map((m) => `${m[1]} ${m[2].trim()}`);
    } else o.home = "none";
    const j = await s.getJson<{ products: any[] }>("/products.json?limit=250");
    if (j?.products) {
      const m = await s.getJson<any>("/meta.json");
      o.shopify = { n: j.products.length, cur: m?.currency, country: m?.country, total: m?.published_products_count, ships: m?.ships_to_countries?.length };
      o.box = j.products.filter((p) => /box|박스|ボックス/i.test(p.title)).slice(0, 14).map((p) => `${p.title.slice(0, 90)} | ${p.vendor} | ${p.variants[0]?.price} ${p.variants[0]?.available} ${p.variants[0]?.sku ?? ""}`);
      const c = await s.getJson<{ collections: any[] }>("/collections.json?limit=250");
      o.cols = c?.collections?.filter((c) => /box|박스|ボックス|sealed|未開封/i.test(c.title + c.handle)).slice(0, 25).map((c) => `${c.handle}:${c.products_count}`);
    }
    const r = await s.getText("/robots.txt"); o.robots = r?.replace(/\n+/g, " / ").slice(0, 350);
  } catch (e) { o.stop = String((e as Error).message); }
  console.log("PROBE " + JSON.stringify(o));
});
}
main();
