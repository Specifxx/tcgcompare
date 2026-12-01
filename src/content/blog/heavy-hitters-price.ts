import type { Post } from "./types";

// Keyword run, 1 Dec 2026: "heavy hitters price" had 136 Search Console impressions in 28 days at position 7.5 and no
// click, landing on the Unova product page. The search is ambiguous (Pokémon's Unova Heavy Hitters Premium Collection,
// due 4 Dec 2026, and Flesh and Blood's Heavy Hitters set), so this answers both from the day's data. Prices are tokens;
// the only fixed facts are ICv2's release date, retail price and contents (17 Sep 2026 article).
export const heavyHittersPrice: Post = {
  slug: "heavy-hitters-price",
  title: "Heavy Hitters Price: Pokémon Unova Premium Collection and FaB Box",
  description: "Heavy Hitters prices today: Pokémon's Unova Heavy Hitters Premium Collection (out 4 December) and the Flesh and Blood Heavy Hitters booster box.",
  date: "2026-12-01",
  keywords: ["heavy hitters price", "unova heavy hitters premium collection price", "unova heavy hitters premium collection", "heavy hitters premium collection release date", "flesh and blood heavy hitters booster box price", "heavy hitters booster box"],
  html: `
<p>Two different products share the name. The Pokémon <strong>Unova Heavy Hitters Premium Collection</strong> is {{price:668632}} on TCGplayer's market price today, and the Flesh and Blood <strong>Heavy Hitters booster box</strong> is {{price:528086}}. Below is what each one is, what it costs and where the cheapest store listing is, refreshed with every daily import.</p>

{{figure:668632}}

<h2>Pokémon: Unova Heavy Hitters Premium Collection</h2>
<p>ICv2 reported on 17 September 2026 that the collection reaches retail on <strong>4 December 2026</strong> at a retail price of <strong>$59.99</strong>. It holds promo cards of Zekrom ex, Reshiram ex, Victini, Zoroark and Kyurem ex, six Black Bolt and six White Flare booster packs, and a Pokémon TCG Live code card.</p>
<p>TCGplayer's market price for it is {{price:668632}}: compare that with the $59.99 retail price before you order. Open {{card:668632}} to see every store that lists it, cheapest first. A listing before 4 December is a pre-order, so check the store's ship date as well as its price.</p>
<p>Because the box is twelve packs plus promos, it helps to know what the packs cost on their own: a {{card:630434}} is {{price:630434}} and a {{card:630699}} is {{price:630699}} on TCGplayer's market price. The two sets' sealed products:</p>
<h3>Black Bolt</h3>
{{sealed:24325}}
<h3>White Flare</h3>
{{sealed:24326}}

<h2>Flesh and Blood: Heavy Hitters</h2>
<p>Heavy Hitters is also a Flesh and Blood set. Its booster box is {{price:528086}} and a single booster pack {{price:528085}} on TCGplayer's market price. Open {{card:528086}} for the store rows; more stores carry the box than the case ({{card:528087}}, {{price:528087}}).</p>

{{figure:528086}}

<p>For every Flesh and Blood box side by side, see <a href="/blog/flesh-and-blood-booster-box-prices-by-set">Flesh and Blood booster box prices by set</a>.</p>

<h2>Buying either one well</h2>
<ul>
<li>Compare the store rows on the product page: the cheapest store can sit above or below TCGplayer's market price.</li>
<li>Prices on a new release move in the first weeks. Set a <a href="/tools/deal-finder">Deal Finder</a> check rather than paying a launch-week premium.</li>
<li>Store prices are before delivery. Check the store's cart for the total.</li>
</ul>
<p>Every <a href="/games/pokemon">Pokémon sealed product</a> and every <a href="/games/flesh-and-blood">Flesh and Blood sealed product</a> is on its game hub.</p>
`,
  faq: [
    { q: "How much is the Unova Heavy Hitters Premium Collection?", a: "TCGplayer's market price today is {{price:668632}}. ICv2 reported a retail price of $59.99." },
    { q: "When does the Unova Heavy Hitters Premium Collection come out?", a: "ICv2 reported a retail release on 4 December 2026." },
    { q: "What is in the Unova Heavy Hitters Premium Collection?", a: "Per ICv2: Zekrom ex, Reshiram ex, Victini, Zoroark and Kyurem ex promo cards, six Black Bolt and six White Flare booster packs, and a Pokémon TCG Live code card." },
    { q: "How much is a Flesh and Blood Heavy Hitters booster box?", a: "TCGplayer's market price today is {{price:528086}}." },
  ],
};
