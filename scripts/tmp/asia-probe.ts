import fs from "node:fs";
import { StoreSession, RequestBudget, eachStore } from "../../src/lib/import/polite-http";
const L: [string, string[]][] = [
 ["https://www.toreca-ace.com", ["/view/category/pokemon-card","/view/category/onepiece-card"]],
 ["https://www.torecacrown-shop.com", ["/sitemap.xml"]],
 ["https://pokemon.fukufukutoreka.com", ["/sitemap.xml"]],
 ["https://onepiece.fukufukutoreka.com", ["/products/list?category_id=403"]],
 ["https://www.torezamunet.com", ["/sitemap.xml"]],
 ["https://www.cardshop-shinsoku.jp", ["/sitemap.xml"]],
 ["https://www.cardshop-hanjou.jp", ["/sitemap.xml"]],
 ["https://www.toretoku.jp", ["/category/91","/category/91/753"]],
 ["https://tcgbox.co.kr", []], ["https://tcg24.co.kr", ["/category/box/45/"]], ["https://deckodecko.com", ["/product/list.html?cate_no=42","/product/list.html?cate_no=43"]],
 ["https://shop.japan-toreca.com", ["/collections/box/products.json?limit=250"]],
 ["https://www.cardotaku.com", ["/collections/pokemon-card-game-box/products.json?limit=250","/collections/digimon-card-game-box/products.json?limit=250","/collections.json?limit=250"]],
 ["https://hobbiesville.com", ["/collections/chinese-pokemon-cards/products.json?limit=250","/collections/japanese-pokemon/products.json?limit=250"]],
];
async function main() {
  fs.mkdirSync("tmp-fix", { recursive: true });
  const budget = new RequestBudget(300);
  await eachStore(L, async ([base, seeds]) => {
    const h = new URL(base).hostname, s = new StoreSession(base, { budget, perStoreCap: 13, delayMs: h.includes("crown") ? 5000 : 1000 });
    const save = (p: string, t: string | null) => t && fs.writeFileSync(`tmp-fix/${h}__${p.replace(/[^\w.-]+/g, "_").slice(0, 80)}`, t.slice(0, 900_000));
    try {
      const home = seeds[0]?.includes("products.json") ? null : await s.getText("/"); save("home.html", home);
      for (const p of seeds) save(p, await s.getText(p));
      if (home) {
        const seen = new Set(seeds); let n = 0;
        for (const m of home.matchAll(/<a[^>]+href="([^"#]+)"[^>]*>([\s\S]{0,300}?)<\/a>/g)) {
          let u: URL; try { u = new URL(m[1].replace(/&amp;/g, "&"), base); } catch { continue; }
          const t = decodeURIComponent(u.pathname) + m[2].replace(/<[^>]+>/g, "");
          const p = u.pathname + u.search;
          if (u.hostname !== h || seen.has(p) || /\/product(s)?\/(detail\/)?\d/.test(p) || !/box|박스|ボックス|未開封/i.test(t)) continue;
          seen.add(p); if (n++ >= 6) break; save(p, await s.getText(p));
        }
      }
      console.log("OK", h, s.requests);
    } catch (e) { console.log("STOP", h, (e as Error).message); }
  }, 6);
}
main();
