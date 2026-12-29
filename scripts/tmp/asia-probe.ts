import fs from "node:fs";
import { StoreSession, RequestBudget, eachStore } from "../../src/lib/import/polite-http";
const L: [string, string[]][] = [
 ["https://www.cardshop-hanjou.jp", ["/product-list/184","/product-list/185","/product-list/239","/product-list/217"]],
 ["https://pokemon.fukufukutoreka.com", ["/products/list?category_id=344"]],
 ["https://www.cardshop-shinsoku.jp", ["/product-list/4?page=2","/product-list/4?page=3","/product-list/6?page=2"]],
 ["https://tcgbox.co.kr", ["/category/%ED%99%95%EC%9E%A5%ED%8C%A9-BOX/191/?page=2"]],
 ["https://tcg24.co.kr", ["/product/list.html?cate_no=46&page=2"]],
 ["https://deckodecko.com", ["/product/list.html?cate_no=42&page=2","/product/list.html?cate_no=149","/product/list.html?cate_no=150"]],
 ["https://beehivetcg.com", ["/meta.json","/collections.json?limit=250","/products.json?limit=250","/policies/shipping-policy"]],
 ["https://www.topdraw.hk", ["/meta.json","/collections.json?limit=250"]],
 ["https://samuraitcg.shop", ["/meta.json","/collections.json?limit=250","/policies/shipping-policy"]],
 ["https://timexjapan.com", ["/meta.json","/collections.json?limit=250","/policies/shipping-policy"]],
 ["https://poke-collect.com", ["/meta.json","/collections.json?limit=250","/policies/shipping-policy"]],
 ["https://www.cardotaku.com", ["/meta.json","/policies/shipping-policy","/pages/shipping","/collections.json?limit=250"]],
 ["https://hobbiesville.com", ["/pages/shipping-information"]],
 ["https://www.wishingstarhk.com", ["/robots.txt","/c/M2"]],
 ["https://cardland.com.hk", ["/"]],
 ["https://pokemonhubs.com", ["/ptcg/m7-aura-seeker-card-list/"]],
];
async function main() {
  fs.rmSync("tmp-fix", { recursive: true, force: true }); fs.mkdirSync("tmp-fix", { recursive: true });
  const budget = new RequestBudget(300);
  await eachStore(L, async ([base, seeds]) => {
    const h = new URL(base).hostname, s = new StoreSession(base, { budget, perStoreCap: 13, delayMs: h.includes("crown") ? 5000 : 1000 });
    const save = (p: string, t: string | null) => t && fs.writeFileSync(`tmp-fix/${h}__${p.replace(/[^\w.-]+/g, "_").slice(0, 80)}`, t.slice(0, 900_000));
    try {
      const home = true ? null : await s.getText("/"); save("home.html", home);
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
// run 1
// run 2
